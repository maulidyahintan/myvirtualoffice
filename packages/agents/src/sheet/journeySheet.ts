// Keep the owner's Google Sheet checklist and the dashboard's posted ticks in step: every approved post gets a row,
// a box ticked (or cleared) in the sheet since the last sync goes to the post, and the post's ticks go back to the
// sheet. The sheet is made the first time, in the layout the owner asked for.
import fs from 'node:fs';
import path from 'node:path';
import type { sheets_v4 } from 'googleapis';
import {
  JOURNEY_SHEET_PROBLEM_FILE,
  JOURNEY_SHEET_STATE_FILE,
  SHEET_HEADER_ROWS,
  SHEET_ID_COLUMN,
  SHEET_TICK_COLUMNS,
  SHEET_TITLE,
  cellTick,
  getJourneyPost,
  isLongJourney,
  isAllTicked,
  isoToLocal,
  overdueTicks,
  listJourneyPosts,
  loadConfig,
  mergeTicks,
  paths,
  postTicks,
  postsFromTicks,
  sameTicks,
  sheetEpisodeLabel,
  sheetHeader,
  usesTickColumn,
  updateJourneyPost,
  writeJsonAtomic,
  type JourneyPost,
} from '@kantor/shared';
import { sheetsClient } from '../drive/client.ts';

/** Sheets asked to do the work, so tests can hand in a fake one. */
export type SheetsApi = Pick<sheets_v4.Sheets, 'spreadsheets'>;

/** What the last sync left: the sheet, and per post its row and the ticks written there. */
export interface JourneySheetState {
  spreadsheetId: string;
  sheetId: number;
  url: string;
  rows: Record<string, { row: number; ticks: boolean[] }>;
}

export const journeySheetStateFile = () => path.join(paths.data(), JOURNEY_SHEET_STATE_FILE);
/** Why the last sync failed, for the dashboard; removed after a good sync. */
export const journeySheetProblemFile = () => path.join(paths.data(), JOURNEY_SHEET_PROBLEM_FILE);

export function readJourneySheetState(): JourneySheetState | undefined {
  try {
    return JSON.parse(fs.readFileSync(journeySheetStateFile(), 'utf8')) as JourneySheetState;
  } catch {
    // no sheet made yet
    return undefined;
  }
}

/** The link the owner opens to tick what is posted; undefined before the sheet is made. */
export function journeyChecklistUrl(): string | undefined {
  const state = readJourneySheetState();
  return state && `${state.url}?gid=${state.sheetId}#gid=${state.sheetId}`;
}

const LAST_COLUMN = String.fromCharCode('A'.charCodeAt(0) + SHEET_ID_COLUMN);
const FIRST_TICK_COLUMN = 2;
const COLUMN_WIDTHS_PX = { no: 50, episode: 420, tick: 80 };
const HEADER_FILL = { red: 0.93, green: 0.9, blue: 0.97 };

const range = (start: number, end: number, from: number, to: number, sheetId: number) => ({ sheetId, startRowIndex: start, endRowIndex: end, startColumnIndex: from, endColumnIndex: to });

/** Merges, bold centred headers with borders, frozen header rows, column widths and the hidden id column. */
function headerFormat(sheetId: number): sheets_v4.Schema$Request[] {
  const reels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'reel').length;
  const ticksEnd = FIRST_TICK_COLUMN + SHEET_TICK_COLUMNS.length;
  const border = { style: 'SOLID' };
  return [
    { mergeCells: { range: range(0, 2, 0, 1, sheetId), mergeType: 'MERGE_ALL' } },
    { mergeCells: { range: range(0, 2, 1, 2, sheetId), mergeType: 'MERGE_ALL' } },
    { mergeCells: { range: range(0, 1, FIRST_TICK_COLUMN, FIRST_TICK_COLUMN + reels, sheetId), mergeType: 'MERGE_ALL' } },
    { mergeCells: { range: range(0, 1, FIRST_TICK_COLUMN + reels, ticksEnd, sheetId), mergeType: 'MERGE_ALL' } },
    {
      repeatCell: {
        range: range(0, SHEET_HEADER_ROWS, 0, ticksEnd, sheetId),
        cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: 'CENTER', verticalAlignment: 'MIDDLE', backgroundColor: HEADER_FILL, wrapStrategy: 'WRAP' } },
        fields: 'userEnteredFormat(textFormat,horizontalAlignment,verticalAlignment,backgroundColor,wrapStrategy)',
      },
    },
    { updateBorders: { range: range(0, SHEET_HEADER_ROWS, 0, ticksEnd, sheetId), top: border, bottom: border, left: border, right: border, innerHorizontal: border, innerVertical: border } },
    { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: SHEET_HEADER_ROWS } }, fields: 'gridProperties.frozenRowCount' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: COLUMN_WIDTHS_PX.no }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: 2 }, properties: { pixelSize: COLUMN_WIDTHS_PX.episode }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: FIRST_TICK_COLUMN, endIndex: ticksEnd }, properties: { pixelSize: COLUMN_WIDTHS_PX.tick }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: SHEET_ID_COLUMN, endIndex: SHEET_ID_COLUMN + 1 }, properties: { hiddenByUser: true }, fields: 'hiddenByUser' } },
  ];
}

/** A box whose posting time passed without a tick; the others go back to white. */
const OVERDUE_FILL = { red: 0.96, green: 0.6, blue: 0.6 };
const CLEAR_FILL = { red: 1, green: 1, blue: 1 };
/** A cell the row has no use for: a long video has no carousel. */
const UNUSED_FILL = { red: 0.9, green: 0.9, blue: 0.9 };

/** Paint each row's overdue boxes red and the rest white. */
function overdueColours(rows: JourneySheetState['rows'], sheetId: number, nowLocal: string): sheets_v4.Schema$Request[] {
  const times = loadConfig().journeySchedule?.times;
  return Object.entries(rows).map(([id, { row, ticks }]) => {
    const post = listJourneyPosts().find((p) => p.id === id)!;
    const overdue = overdueTicks(post, ticks, times, nowLocal);
    const usedFill = (late: boolean) => (late ? OVERDUE_FILL : CLEAR_FILL);
    return {
      updateCells: {
        range: range(row - 1, row, FIRST_TICK_COLUMN, SHEET_ID_COLUMN, sheetId),
        rows: [{ values: overdue.map((late, i) => ({ userEnteredFormat: { backgroundColor: usesTickColumn(post, SHEET_TICK_COLUMNS[i]) ? usedFill(late) : UNUSED_FILL } })) }],
        fields: 'userEnteredFormat.backgroundColor',
      },
    };
  });
}

/** Hide the rows posted everywhere and show the others again (a box cleared brings its row back). */
function rowVisibility(rows: JourneySheetState['rows'], sheetId: number): sheets_v4.Schema$Request[] {
  return Object.entries(rows).map(([id, { row, ticks }]) => ({
    updateDimensionProperties: {
      range: { sheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row },
      properties: { hiddenByUser: isAllTicked(getJourneyPost(id)!, ticks) },
      fields: 'hiddenByUser',
    },
  }));
}

/** Tick boxes in the cells a row uses; a long video's carousel cells have none (a box there would read as unticked). */
function tickBoxes(rows: JourneySheetState['rows'], sheetId: number): sheets_v4.Schema$Request[] {
  const firstCarousel = FIRST_TICK_COLUMN + SHEET_TICK_COLUMNS.findIndex((c) => c.kind === 'carousel');
  const rule = { condition: { type: 'BOOLEAN' } };
  return Object.entries(rows).flatMap(([id, { row }]) => [
    { setDataValidation: { range: range(row - 1, row, FIRST_TICK_COLUMN, firstCarousel, sheetId), rule } },
    { setDataValidation: { range: range(row - 1, row, firstCarousel, SHEET_ID_COLUMN, sheetId), ...(isLongJourney(getJourneyPost(id)!) ? {} : { rule }) } },
  ]);
}

/** Make the sheet with its header. */
async function createSheet(api: SheetsApi): Promise<JourneySheetState> {
  const made = await api.spreadsheets.create({ requestBody: { properties: { title: SHEET_TITLE } }, fields: 'spreadsheetId,spreadsheetUrl,sheets.properties.sheetId' });
  const spreadsheetId = made.data.spreadsheetId!;
  const sheetId = made.data.sheets?.[0]?.properties?.sheetId ?? 0;
  await api.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: headerFormat(sheetId) } });
  return { spreadsheetId, sheetId, url: made.data.spreadsheetUrl!, rows: {} };
}

/** The approved posts in the order they go live. */
function approvedPosts(): JourneyPost[] {
  return listJourneyPosts()
    .filter((p) => (p.status === 'ready' || p.status === 'posted') && p.scheduledFor)
    .sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!));
}

/** The ticks in the sheet per post id, read by the hidden id column. */
async function sheetTicks(api: SheetsApi, state: JourneySheetState): Promise<Map<string, { row: number; ticks: boolean[] }>> {
  const read = await api.spreadsheets.values.get({
    spreadsheetId: state.spreadsheetId,
    range: `A${SHEET_HEADER_ROWS + 1}:${LAST_COLUMN}`,
    valueRenderOption: 'UNFORMATTED_VALUE',
  });
  const found = new Map<string, { row: number; ticks: boolean[] }>();
  (read.data.values ?? []).forEach((cells, i) => {
    const id = String(cells[SHEET_ID_COLUMN] ?? '');
    if (id) found.set(id, { row: SHEET_HEADER_ROWS + 1 + i, ticks: SHEET_TICK_COLUMNS.map((_, k) => cellTick(cells[FIRST_TICK_COLUMN + k])) });
  });
  return found;
}

/** Take the merged ticks into the post when they differ from its own; answers whether they did. */
function takeTicks(post: JourneyPost, ticks: boolean[], nowIso: string): boolean {
  if (sameTicks(ticks, postTicks(post))) return false;
  const next = postsFromTicks(post, ticks, nowIso);
  updateJourneyPost(post.id, (p) => {
    p.posted = next.posted;
    p.carouselPosted = next.carouselPosted;
    p.facebookStory = next.facebookStory;
    p.status = next.status;
    p.log.push({ time: nowIso, by: 'spreadsheet', message: 'Centang diperbarui dari Google Spreadsheet' });
  });
  return true;
}

/**
 * Sync the sheet and the dashboard: new approved posts get a row at the bottom (rows never move, so the owner's
 * place stays), each post takes the boxes changed in the sheet, and the sheet takes every post's ticks. `ticked` are
 * the posts that took a change.
 */
export async function syncJourneySheet(
  api: SheetsApi | undefined = sheetsClient(),
  nowIso = new Date().toISOString(),
  nowLocal = isoToLocal(new Date().toISOString(), loadConfig().timeZone).slice(0, 16),
): Promise<{ state: JourneySheetState; ticked: string[] }> {
  if (!api) throw new Error('Google belum terhubung. Jalankan sekali: npm run auth:drive');
  const state = readJourneySheetState() ?? (await createSheet(api));
  // the header carries the posting times, so it follows the schedule each time
  await api.spreadsheets.values.update({ spreadsheetId: state.spreadsheetId, range: `A1:${LAST_COLUMN}2`, valueInputOption: 'RAW', requestBody: { values: sheetHeader(loadConfig().journeySchedule?.times) } });
  const inSheet = await sheetTicks(api, state);
  let nextRow = Math.max(SHEET_HEADER_ROWS, ...[...inSheet.values()].map((r) => r.row)) + 1;
  const rows: JourneySheetState['rows'] = {};
  const ticked: string[] = [];
  for (const post of approvedPosts()) {
    const there = inSheet.get(post.id);
    const ticks = mergeTicks(postTicks(post), there?.ticks, state.rows[post.id]?.ticks);
    if (takeTicks(post, ticks, nowIso)) ticked.push(post.id);
    rows[post.id] = { row: there?.row ?? nextRow++, ticks };
  }
  const data = Object.entries(rows).map(([id, { row, ticks }]) => {
    const post = listJourneyPosts().find((p) => p.id === id)!;
    return { range: `A${row}:${LAST_COLUMN}${row}`, values: [[row - SHEET_HEADER_ROWS, sheetEpisodeLabel(post), ...ticks.map((tick, i) => (usesTickColumn(post, SHEET_TICK_COLUMNS[i]) ? tick : '')), id]] };
  });
  if (data.length) {
    await api.spreadsheets.values.batchUpdate({ spreadsheetId: state.spreadsheetId, requestBody: { valueInputOption: 'RAW', data } });
    const lastRow = Math.max(...Object.values(rows).map((r) => r.row));
    await api.spreadsheets.batchUpdate({
      spreadsheetId: state.spreadsheetId,
      requestBody: {
        requests: [
          { repeatCell: { range: range(SHEET_HEADER_ROWS, lastRow, FIRST_TICK_COLUMN, SHEET_ID_COLUMN, state.sheetId), cell: { userEnteredFormat: { horizontalAlignment: 'CENTER' } }, fields: 'userEnteredFormat.horizontalAlignment' } },
          ...tickBoxes(rows, state.sheetId),
          ...rowVisibility(rows, state.sheetId),
          ...overdueColours(rows, state.sheetId, nowLocal),
          // sheets made before the header carried times: let its lines wrap
          { repeatCell: { range: range(0, SHEET_HEADER_ROWS, 0, SHEET_ID_COLUMN, state.sheetId), cell: { userEnteredFormat: { wrapStrategy: 'WRAP' } }, fields: 'userEnteredFormat.wrapStrategy' } },
        ],
      },
    });
  }
  const saved = { ...state, rows: { ...state.rows, ...rows } };
  writeJsonAtomic(journeySheetStateFile(), saved);
  fs.rmSync(journeySheetProblemFile(), { force: true });
  return { state: saved, ticked };
}

/** Sync, and report a failure without failing the job that started it. Answers the posts ticked in the sheet. */
export async function syncJourneySheetLogged(api: SheetsApi | undefined = sheetsClient()): Promise<string[]> {
  try {
    const { state, ticked } = await syncJourneySheet(api);
    console.log(`Google Spreadsheet: ${Object.keys(state.rows).length} baris · ${state.url}`);
    return ticked;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const project = /has not been used in project (\d+)|is disabled/.test(message) ? /project (\d+)/.exec(message)?.[1] : undefined;
    const problem = project
      ? `Google Sheets API belum diaktifkan. Buka https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=${project}, klik "Aktifkan" (Enable), tunggu ±1 menit, lalu klik "Sinkronkan sekarang"`
      : `Gagal menyinkronkan Google Spreadsheet: ${message.slice(0, 300)}`;
    console.error(problem);
    fs.writeFileSync(journeySheetProblemFile(), problem);
    return [];
  }
}
