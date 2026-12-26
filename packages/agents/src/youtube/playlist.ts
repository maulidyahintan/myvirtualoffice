// Playlist YouTube per tipe video: cari playlist channel berdasarkan nama, buat kalau belum ada,
// lalu masukkan video (tanpa dobel). Shorts punya playlist sendiri ("Hafalan Shorts"), terpisah dari video
// biasa. ID playlist disimpan di kantor.config.json (youtubePlaylists).
import type { youtube_v3 } from 'googleapis';
import { loadConfig, playlistName, saveConfig, type AppConfig, type Episode } from '@kantor/shared';
import { youtubeWrite } from './client.ts';

const DESKRIPSI: Record<string, string> = {
  Hafalan: 'Hafalan surat-surat pendek Al-Qur\'an untuk anak, ayat demi ayat dan diulang supaya mudah diingat.',
  'Asbabun Nuzul': 'Kisah sebab turunnya ayat Al-Qur\'an, diceritakan dengan bahasa sederhana untuk anak.',
  'Obrolan Islami Anak': 'Obrolan hangat Mamas dan Ibu tentang adab, doa harian, dan akhlak islami untuk anak.',
};

/** Playlist description; a Shorts playlist reuses its series text. */
function description(name: string): string {
  const base = name.replace(/ Shorts$/, '');
  const text = DESKRIPSI[base] ?? `Kumpulan video ${base} untuk anak.`;
  return base === name ? text : `${text} Versi Shorts (video pendek).`;
}

/** Where the ids of a channel's playlists are kept in the config: each channel has its own. */
type PlaylistCache = keyof Pick<AppConfig, 'youtubePlaylists' | 'journeyPlaylists'>;

/** A playlist of one channel. */
export interface PlaylistTarget {
  youtube: Pick<youtube_v3.Youtube, 'playlists' | 'playlistItems'>;
  cache: PlaylistCache;
  name: string;
  /** Written on the playlist when it is made. */
  description: string;
}

/** The playlist's ID: from the config, from the channel's playlists, or newly made. */
export async function findOrCreatePlaylist({ youtube: yt, cache, name, description: text }: PlaylistTarget): Promise<{ id: string; isNew: boolean }> {
  const cached = loadConfig()[cache]?.[name];
  if (cached) return { id: cached, isNew: false };

  let id: string | undefined;
  let pageToken: string | undefined;
  do {
    const r = await yt.playlists.list({ part: ['snippet'], mine: true, maxResults: 50, pageToken });
    id = r.data.items?.find((p) => p.snippet?.title?.trim().toLowerCase() === name.toLowerCase())?.id ?? undefined;
    pageToken = r.data.nextPageToken ?? undefined;
  } while (!id && pageToken);

  let isNew = false;
  if (!id) {
    const r = await yt.playlists.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: { title: name, description: text, defaultLanguage: 'id' },
        status: { privacyStatus: 'public' },
      },
    });
    id = r.data.id!;
    isNew = true;
  }
  const latest = loadConfig();
  saveConfig({ ...latest, [cache]: { ...latest[cache], [name]: id } });
  return { id, isNew };
}

/** Put a video in a playlist unless it is there already; returns what was done, for the log. */
export async function putInPlaylist({ youtube: yt, name }: PlaylistTarget, { id, isNew }: { id: string; isNew: boolean }, videoId: string): Promise<string> {
  return retryOnNotFound(async () => {
    const existing = await yt.playlistItems.list({ part: ['id'], playlistId: id, videoId, maxResults: 1 });
    if (existing.data.items?.length) return `Sudah ada di playlist "${name}"`;
    await yt.playlistItems.insert({
      part: ['snippet'],
      requestBody: { snippet: { playlistId: id, resourceId: { kind: 'youtube#video', videoId } } },
    });
    return `Dimasukkan ke playlist "${name}"${isNew ? ' (playlist baru dibuat)' : ''}`;
  });
}

/**
 * Add episode video to playlist according to its type. If video already in playlist, won't add again.
 * Returns playlist name & ID, plus message for log.
 */
export async function addToPlaylist(ep: Episode, videoId: string): Promise<{ name: string; id: string; message: string }> {
  const cfg = loadConfig();
  // Manually filled playlist ID per series is prioritized (regular videos only: Shorts go to their own playlist)
  const manual = ep.idea.format === 'short' ? undefined : cfg.series.find((s) => s.id === ep.idea.series)?.playlistId?.trim();
  const name = playlistName(ep, cfg);
  const target: PlaylistTarget = { youtube: youtubeWrite(), cache: 'youtubePlaylists', name, description: description(name) };
  const playlist = manual ? { id: manual, isNew: false } : await findOrCreatePlaylist(target);
  return { name, id: playlist.id, message: await putInPlaylist(target, playlist, videoId) };
}

/**
 * Newly created playlist needs a few seconds before it can be used ("playlist cannot be found"),
 * so that error is retried with increasing delays (±2, 4, 6, 8, 10 seconds).
 */
async function retryOnNotFound<T>(work: () => Promise<T>): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await work();
    } catch (e) {
      const notFound = /playlistNotFound|playlist identified .* cannot be found/i.test(String((e as Error).message));
      if (!notFound || i > 5) throw e;
      await new Promise((r) => setTimeout(r, i * 2000));
    }
  }
}

/** Keluarkan video dari playlist (misal video lama yang dijadikan private setelah diedit ulang). */
export async function removeFromPlaylist(playlistId: string, videoId: string) {
  const yt = youtubeWrite();
  const r = await yt.playlistItems.list({ part: ['id'], playlistId, videoId, maxResults: 5 });
  for (const item of r.data.items ?? []) if (item.id) await yt.playlistItems.delete({ id: item.id });
}
