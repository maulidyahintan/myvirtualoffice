import fs from 'node:fs';
import path from 'node:path';
import { paths } from '@kantor/shared';
import { fileResponse } from '@/lib/fileResponse';

const TIPE: Record<string, string> = { '.mp4': 'video/mp4', '.png': 'image/png' };

// Menyajikan hasil render (video & thumbnail) ke dashboard, dengan dukungan Range
// supaya video bisa di-seek.
export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const nama = path.basename(file); // cegah path traversal
  const ext = path.extname(nama);
  const lokasi = path.join(paths.renders(), nama);
  if (!TIPE[ext] || !fs.existsSync(lokasi)) return new Response('Tidak ditemukan', { status: 404 });
  return fileResponse(req, lokasi, TIPE[ext]);
}
