// Upload an approved tasnie.journey reel by itself to the brand's own YouTube channel as a Short, going live at the
// post's YouTube slot. The channel is connected separately from the children's channel; the other
// platforms are posted by hand.
import fs from 'node:fs';
import path from 'node:path';
import type { youtube_v3 } from 'googleapis';
import {
  getJourneyPost,
  journeyFilesDir,
  journeyPublishAt,
  journeyYoutubeSnippet,
  loadConfig,
  updateJourneyPost,
  withPlatformPosted,
  JOURNEY_PLATFORM_LABEL,
  type JourneyAutoPlatform,
  type JourneyPost,
} from '@kantor/shared';
import { commandErrorMessage } from './commandError.ts';
import { youtubeWrite } from './youtube/client.ts';
import { fillAsbabPlaylists } from './youtube/journeyPlaylist.ts';

/** YouTube category "People & Blogs": reflections for adults, not children's education. */
const PEOPLE_AND_BLOGS_CATEGORY = '22';

export interface JourneyUpload {
  url: string;
  /** ISO time it goes live; undefined = live right away. */
  publishAt?: string;
  /** The channel it went to, so the owner can see it is the journey channel. */
  account: string;
}

/** What the uploads need from outside, so tests can hand in fakes. */
export interface JourneyPublishDeps {
  youtube: () => Pick<youtube_v3.Youtube, 'videos' | 'channels'>;
  now: () => Date;
  /** Put the uploaded asbabun nuzul episodes in their playlists. */
  fillPlaylists: () => Promise<unknown>;
}

const defaultDeps: JourneyPublishDeps = {
  youtube: () => youtubeWrite('journey'),
  now: () => new Date(),
  fillPlaylists: () => fillAsbabPlaylists(),
};

/** The post with its rendered reel on disk, or an error saying what is missing. */
function readyReel(id: string): { post: JourneyPost & { script: NonNullable<JourneyPost['script']> }; file: string } {
  const post = getJourneyPost(id);
  if (!post) throw new Error(`Postingan journey ${id} tidak ditemukan`);
  if (post.status !== 'ready' && post.status !== 'posted') throw new Error('Reel belum disetujui');
  if (!post.script || !post.files?.reel) throw new Error('Reel belum dirender');
  const file = path.join(journeyFilesDir(id), post.files.reel);
  if (!fs.existsSync(file)) throw new Error(`File reel tidak ada di laptop: ${post.files.reel}`);
  return { post: post as JourneyPost & { script: NonNullable<JourneyPost['script']> }, file };
}

/**
 * Upload the reel as a Short (or a long post's 16:9 video as a regular video) to the tasnie.journey channel,
 * scheduled at the post's slot when still ahead.
 */
export async function uploadJourneyToYoutube(id: string, deps: JourneyPublishDeps = defaultDeps): Promise<JourneyUpload> {
  const { post, file } = readyReel(id);
  const youtube = deps.youtube();
  const channel = (await youtube.channels.list({ part: ['snippet'], mine: true })).data.items?.[0]?.snippet?.title ?? 'channel tidak dikenal';
  const cfg = loadConfig();
  const publishAt = journeyPublishAt(post.scheduledFor, cfg.timeZone, deps.now().toISOString());
  const snippet = journeyYoutubeSnippet(post.script, post.captions?.youtube, post.format);
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    notifySubscribers: true,
    requestBody: {
      snippet: { ...snippet, categoryId: PEOPLE_AND_BLOGS_CATEGORY, defaultLanguage: 'id', defaultAudioLanguage: 'id' },
      status: {
        // a scheduled video must be private until publishAt
        privacyStatus: publishAt ? 'private' : 'public',
        publishAt,
        selfDeclaredMadeForKids: false,
        // the narrator is a realistic AI voice, which YouTube asks to disclose
        containsSyntheticMedia: true,
        embeddable: true,
      },
    },
    media: { body: fs.createReadStream(file) },
  });
  const videoId = res.data.id;
  if (!videoId) throw new Error('YouTube tidak mengembalikan id video');
  // a long video is watched on its own page, a Short in the Shorts player
  const url = post.format === 'long' ? `https://www.youtube.com/watch?v=${videoId}` : `https://www.youtube.com/shorts/${videoId}`;
  return { url, publishAt, account: channel };
}

const UPLOADERS: Record<JourneyAutoPlatform, (id: string, deps?: JourneyPublishDeps) => Promise<JourneyUpload>> = {
  youtube: uploadJourneyToYoutube,
};

/** Upload to one platform and record it on the post: posted with its link, or a note saying why it failed. */
export async function publishJourney(id: string, platform: JourneyAutoPlatform, deps: JourneyPublishDeps = defaultDeps): Promise<JourneyUpload> {
  const upload = await uploadAndRecord(id, platform, deps);
  if (getJourneyPost(id)?.asbab) await deps.fillPlaylists();
  return upload;
}

async function uploadAndRecord(id: string, platform: JourneyAutoPlatform, deps: JourneyPublishDeps): Promise<JourneyUpload> {
  const label = JOURNEY_PLATFORM_LABEL[platform];
  try {
    const upload = await UPLOADERS[platform](id, deps);
    const time = deps.now().toISOString();
    const when = upload.publishAt ? `terjadwal ${upload.publishAt}` : 'langsung tayang';
    updateJourneyPost(id, (p) => {
      const { posted, status } = withPlatformPosted(p.posted, platform, time, upload.url, p.carouselPosted, p.format);
      p.posted = posted;
      p.status = status;
      p.note = undefined;
      p.log.push({ time, by: platform, message: `Diupload otomatis ke ${label} (${upload.account}), ${when}: ${upload.url}` });
    });
    return upload;
  } catch (error) {
    const message = `Upload otomatis ke ${label} gagal: ${commandErrorMessage(error instanceof Error ? error.message : String(error), 'journey-upload')}`;
    updateJourneyPost(id, (p) => {
      p.note = message;
      p.log.push({ time: deps.now().toISOString(), by: platform, message });
    });
    throw new Error(message, { cause: error });
  }
}
