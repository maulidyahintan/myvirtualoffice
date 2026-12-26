import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-sheet-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const shared = await import('@kantor/shared');
const { journeyChecklistUrl, syncJourneySheet } = await import('./journeySheet.ts');
type SheetsApi = import('./journeySheet.ts').SheetsApi;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

/** A sheet in memory: cells by "row:column" (1-based row, 0-based column). */
function fakeSheets() {
  const cells = new Map<string, unknown>();
  const colIndex = (letter: string) => letter.charCodeAt(0) - 65;
  const write = (range: string, values: unknown[][]) => {
    const [, col, row] = /^([A-Z])(\d+)/.exec(range)!;
    values.forEach((r, i) => r.forEach((v, k) => cells.set(`${Number(row) + i}:${colIndex(col) + k}`, v)));
  };
  const api = {
    create: vi.fn(async () => ({ data: { spreadsheetId: 'S1', spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/S1', sheets: [{ properties: { sheetId: 0 } }] } })),
    batchUpdate: vi.fn(async () => ({ data: {} })),
    values: {
      update: vi.fn(async ({ range, requestBody }: { range: string; requestBody: { values: unknown[][] } }) => {
        write(range, requestBody.values);
        return { data: {} };
      }),
      batchUpdate: vi.fn(async ({ requestBody }: { requestBody: { data: { range: string; values: unknown[][] }[] } }) => {
        for (const d of requestBody.data) write(d.range, d.values);
        return { data: {} };
      }),
      get: vi.fn(async () => {
        const rows = [...cells.keys()].map((k) => Number(k.split(':')[0])).filter((r) => r > 2);
        const last = rows.length ? Math.max(...rows) : 2;
        const values = [];
        for (let r = 3; r <= last; r++) values.push(Array.from({ length: 12 }, (_, c) => cells.get(`${r}:${c}`) ?? ''));
        return { data: { values } };
      }),
    },
  };
  return { sheets: { spreadsheets: api } as unknown as SheetsApi, cells, api };
}

function savePost(theme: string, scheduledFor: string, extra: object = {}) {
  const post = shared.createJourneyIdeaPost({ theme, feeling: 'f', angle: '', evidence: '' } as never, 'uji');
  return shared.saveJourneyPost({ ...post, status: 'ready', scheduledFor, script: { title: theme } as never, ...extra });
}

beforeEach(() => fs.rmSync(path.join(root, 'data'), { recursive: true, force: true }));

describe('syncJourneySheet', () => {
  it('makes the sheet once with its header, and a row per approved post in posting order', async () => {
    const { sheets, cells, api } = fakeSheets();
    savePost('kedua', '2026-12-19T16:00');
    savePost('pertama', '2026-12-19T11:00', { posted: { youtube: { at: 'x' } } });
    await syncJourneySheet(sheets, 'now');
    await syncJourneySheet(sheets, 'now');

    expect(api.create).toHaveBeenCalledTimes(1);
    expect(cells.get('1:2')).toBe('Reels');
    expect(cells.get('3:1')).toBe('Sab, 19 Des 11.00 · pertama');
    expect(cells.get('3:4')).toBe(true);
    expect(cells.get('4:0')).toBe(2);
  });

  it('takes a box ticked in the sheet into the post, and a dashboard tick into the sheet', async () => {
    const { sheets, cells } = fakeSheets();
    const post = savePost('lelah', '2026-12-19T11:00');
    await syncJourneySheet(sheets, 'now');

    cells.set('3:6', true); // carousel IG ticked on the phone
    shared.updateJourneyPost(post.id, (p) => {
      p.posted = { tiktok: { at: 'x' } }; // reel TikTok ticked on the dashboard
    });
    expect((await syncJourneySheet(sheets, 'nanti')).ticked).toEqual([post.id]);
    expect((await syncJourneySheet(sheets, 'nanti')).ticked).toEqual([]);

    const saved = shared.getJourneyPost(post.id)!;
    expect(saved.carouselPosted).toEqual({ instagram: { at: 'nanti' } });
    expect(saved.posted).toEqual({ tiktok: { at: 'x' } });
    expect(cells.get('3:3')).toBe(true);
    expect(saved.log.at(-1)?.by).toBe('spreadsheet');
  });

  it('gives a long video a row with boxes for the video only, and links the sheet to tick', async () => {
    const { sheets, cells, api } = fakeSheets();
    expect(journeyChecklistUrl()).toBeUndefined();
    savePost('lebah', '2026-12-27T16:00', { format: 'long', script: { title: 'lebah', shortTitle: 'Lebah' }, posted: { youtube: { at: 'x' } } });
    await syncJourneySheet(sheets, 'now');

    expect(cells.get('3:1')).toContain('🎞️ [VID] Lebah');
    expect([2, 3, 4, 5].map((c) => cells.get(`3:${c}`))).toEqual([false, false, true, false]);
    expect(cells.get('3:6')).toBe('');
    const { requests } = (api.batchUpdate.mock.calls.at(-1) as unknown as [{ requestBody: { requests: { setDataValidation?: { rule?: object; range: { startColumnIndex: number } } }[] } }])[0].requestBody;
    expect(requests.filter((r) => r.setDataValidation && !r.setDataValidation.rule).map((r) => r.setDataValidation!.range.startColumnIndex)).toEqual([6]);
    expect(journeyChecklistUrl()).toBe('https://docs.google.com/spreadsheets/d/S1?gid=0#gid=0');
  });

  it('hides a row once every box is ticked, and shows it again when one is cleared', async () => {
    const { sheets, cells, api } = fakeSheets();
    const allTicked = Object.fromEntries(shared.JOURNEY_PLATFORMS.map((p) => [p, { at: 'x' }]));
    const allCarousels = Object.fromEntries(shared.JOURNEY_CAROUSEL_PLATFORMS.map((p) => [p, { at: 'x' }]));
    savePost('selesai', '2026-12-19T11:00', { posted: allTicked, carouselPosted: allCarousels });
    savePost('belum', '2026-12-19T16:00');
    await syncJourneySheet(sheets, 'now');

    const hidden = (call: number) => {
      const requests = (api.batchUpdate.mock.calls[call] as unknown as [{ requestBody: { requests: { updateDimensionProperties?: { range: { dimension: string; startIndex: number }; properties: { hiddenByUser: boolean } } }[] } }])[0].requestBody.requests;
      return requests.flatMap((r) => (r.updateDimensionProperties?.range.dimension === 'ROWS' ? [[r.updateDimensionProperties.range.startIndex + 1, r.updateDimensionProperties.properties.hiddenByUser]] : []));
    };
    expect(hidden(1)).toEqual([
      [3, true],
      [4, false],
    ]);

    cells.set('3:2', false); // a box cleared in the sheet
    await syncJourneySheet(sheets, 'nanti');
    expect(hidden(2)).toContainEqual([3, false]);
  });
});
