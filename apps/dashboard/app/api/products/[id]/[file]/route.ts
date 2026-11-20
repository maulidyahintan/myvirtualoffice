import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { getProduct, productFilesDir } from '@kantor/shared';

const CONTENT_TYPES: Record<string, string> = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.png': 'image/png' };

// Serves a product's files (PDF, cover, previews) to the dashboard; ?unduh downloads instead of showing.
export async function GET(req: Request, ctx: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await ctx.params;
  const name = path.basename(file); // no path traversal
  const type = CONTENT_TYPES[path.extname(name)];
  if (!type || !getProduct(id)) return new Response('Tidak ditemukan', { status: 404 });
  const location = path.join(productFilesDir(id), name);
  if (!fs.existsSync(location)) return new Response('Tidak ditemukan', { status: 404 });
  const download = new URL(req.url).searchParams.has('unduh');
  return new Response(Readable.toWeb(fs.createReadStream(location)) as ReadableStream, {
    headers: {
      'Content-Type': type,
      'Content-Length': String(fs.statSync(location).size),
      'Cache-Control': 'no-store',
      ...(download ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    },
  });
}
