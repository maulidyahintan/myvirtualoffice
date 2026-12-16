import fs from 'node:fs';
import { Readable } from 'node:stream';

/** Bytes sent per range request when the player does not say where to stop (enough for smooth seeking). */
const RANGE_CHUNK_BYTES = 4_000_000;

/** The byte range a "Range: bytes=a-b" header asks for, clamped to the file; undefined when it is unusable. */
export function parseByteRange(header: string, size: number): { start: number; end: number } | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || size <= 0) return undefined;
  const [, from, to] = match;
  if (!from && !to) return undefined;
  // "bytes=-500" asks for the last 500 bytes
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : Math.min(start + RANGE_CHUNK_BYTES, size - 1);
  return start <= end ? { start, end } : undefined;
}

/**
 * A local file as a response, with Range support so videos can be seeked; `downloadName` makes the browser
 * save it instead of showing it.
 */
export function fileResponse(req: Request, location: string, contentType: string, downloadName?: string): Response {
  const size = fs.statSync(location).size;
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
    ...(downloadName ? { 'Content-Disposition': `attachment; filename="${downloadName}"` } : {}),
  };
  const rangeHeader = req.headers.get('range');
  const range = rangeHeader ? parseByteRange(rangeHeader, size) : undefined;
  if (rangeHeader && !range) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  if (range) {
    const stream = fs.createReadStream(location, range);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${size}`, 'Content-Length': String(range.end - range.start + 1) },
    });
  }
  return new Response(Readable.toWeb(fs.createReadStream(location)) as ReadableStream, { headers: { ...headers, 'Content-Length': String(size) } });
}
