// The asbabun nuzul playlists of the tasnie.journey channel: one for the long videos, one for the Shorts.
import { ASBAB_PLAYLIST, ASBAB_SHORTS_PLAYLIST, asbabPlaylistName, asbabPostsWithoutPlaylist, listJourneyPosts, updateJourneyPost, youtubeVideoId } from '@kantor/shared';
import { youtubeWrite } from './client.ts';
import { findOrCreatePlaylist, putInPlaylist, type PlaylistTarget } from './playlist.ts';

const ABOUT = "Cerita di balik ayat Al-Qur'an, surat demi surat: sebab turunnya ayat dari hadits shahih, dan kisah yang diceritakan di dalam suratnya. Sumbernya dicantumkan di setiap video.";
const DESCRIPTIONS: Record<string, string> = { [ASBAB_PLAYLIST]: ABOUT, [ASBAB_SHORTS_PLAYLIST]: `${ABOUT} Versi singkat (Shorts).` };

type Youtube = PlaylistTarget['youtube'];

const target = (youtube: Youtube, name: string): PlaylistTarget => ({ youtube, cache: 'journeyPlaylists', name, description: DESCRIPTIONS[name] });

/** Make both playlists on the channel when they are not there yet; returns their ids by name. */
export async function ensureAsbabPlaylists(youtube: Youtube = youtubeWrite('journey')): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  for (const name of [ASBAB_PLAYLIST, ASBAB_SHORTS_PLAYLIST]) ids[name] = (await findOrCreatePlaylist(target(youtube, name))).id;
  return ids;
}

/**
 * Put every uploaded episode that is not in its playlist yet in it, so one that failed earlier is picked up at the
 * next upload. A failure is noted on the post and never undoes the upload. Returns how many were put in.
 */
export async function fillAsbabPlaylists(connect: () => Youtube = () => youtubeWrite('journey')): Promise<number> {
  let added = 0;
  for (const post of asbabPostsWithoutPlaylist(listJourneyPosts())) {
    const name = asbabPlaylistName(post);
    const log = (message: string) => ({ time: new Date().toISOString(), by: 'youtube', message });
    try {
      const videoId = youtubeVideoId(post.posted!.youtube!.url);
      if (!videoId) throw new Error(`tautan video tidak dikenali: ${post.posted!.youtube!.url}`);
      const playlistTarget = target(connect(), name);
      const playlist = await findOrCreatePlaylist(playlistTarget);
      const message = await putInPlaylist(playlistTarget, playlist, videoId);
      updateJourneyPost(post.id, (p) => {
        p.youtubePlaylist = { name, id: playlist.id };
        p.log.push(log(message));
      });
      added++;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      updateJourneyPost(post.id, (p) => {
        p.log.push(log(`Belum masuk playlist "${name}", dicoba lagi di upload berikutnya: ${reason.slice(0, 300)}`));
      });
    }
  }
  return added;
}
