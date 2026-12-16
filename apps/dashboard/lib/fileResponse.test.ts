import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fileResponse, parseByteRange } from './fileResponse';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-file-response-'));
const file = path.join(dir, 'reel.mp4');
fs.writeFileSync(file, '0123456789');
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('parseByteRange', () => {
  it('reads a closed range and clamps it to the file', () => {
    expect(parseByteRange('bytes=2-5', 10)).toEqual({ start: 2, end: 5 });
    expect(parseByteRange('bytes=2-50', 10)).toEqual({ start: 2, end: 9 });
  });

  it('reads an open range to the end of the file', () => {
    expect(parseByteRange('bytes=4-', 10)).toEqual({ start: 4, end: 9 });
  });

  it('reads a range of the last bytes', () => {
    expect(parseByteRange('bytes=-3', 10)).toEqual({ start: 7, end: 9 });
  });

  it('refuses a range it cannot serve', () => {
    expect(parseByteRange('bytes=20-', 10)).toBeUndefined();
    expect(parseByteRange('bytes=-', 10)).toBeUndefined();
    expect(parseByteRange('items=1-2', 10)).toBeUndefined();
  });
});

describe('fileResponse', () => {
  it('sends the whole file with its type', async () => {
    const res = fileResponse(new Request('http://x/'), file, 'video/mp4');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('video/mp4');
    expect(await res.text()).toBe('0123456789');
  });

  it('sends the asked range', async () => {
    const res = fileResponse(new Request('http://x/', { headers: { range: 'bytes=2-4' } }), file, 'video/mp4');
    expect(res.status).toBe(206);
    expect(res.headers.get('content-range')).toBe('bytes 2-4/10');
    expect(await res.text()).toBe('234');
  });

  it('answers 416 for a range outside the file', () => {
    expect(fileResponse(new Request('http://x/', { headers: { range: 'bytes=50-' } }), file, 'video/mp4').status).toBe(416);
  });

  it('asks the browser to save the file when it is a download', () => {
    const res = fileResponse(new Request('http://x/'), file, 'video/mp4', 'reel.mp4');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="reel.mp4"');
  });
});
