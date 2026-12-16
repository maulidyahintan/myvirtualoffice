import fs from 'node:fs';
import path from 'node:path';
import { getJourneyPost, journeyFilesDir } from '@kantor/shared';
import { fileResponse } from '@/lib/fileResponse';

const CONTENT_TYPES: Record<string, string> = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.zip': 'application/zip', '.wav': 'audio/wav' };

// Serves a tasnie.journey post's files (reel, slides, carousel ZIP, voices); ?unduh downloads instead of showing.
export async function GET(req: Request, ctx: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await ctx.params;
  const name = path.basename(file); // no path traversal
  const type = CONTENT_TYPES[path.extname(name)];
  if (!type || !getJourneyPost(id)) return new Response('Tidak ditemukan', { status: 404 });
  const location = path.join(journeyFilesDir(id), name);
  if (!fs.existsSync(location)) return new Response('Tidak ditemukan', { status: 404 });
  const download = new URL(req.url).searchParams.has('unduh');
  return fileResponse(req, location, type, download ? `${id}-${name}` : undefined);
}
