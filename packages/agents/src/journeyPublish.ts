// Upload an approved tasnie.journey reel by itself to the brand's own YouTube channel (a Short) and Facebook Page
// (a Reel). Both accounts are connected separately from the children's channel.
import fs from 'node:fs';
import path from 'node:path';
import type { youtube_v3 } from 'googleapis';
import {
  facebookConnection,
  getJourneyPost,
  journeyFilesDir,
  journeyPublishAt,
  journeyYoutubeSnippet,
  loadConfig,
  platformCaption,
  updateJourneyPost,
  withPlatformPosted,
  JOURNEY_PLATFORM_LABEL,
  type FacebookConnection,
  type JourneyAutoPlatform,
  type JourneyPost,
} from '@kantor/shared';
import { facebookPublishTime, uploadReel } from './facebook.ts';
import { youtubeWrite } from './youtube/client.ts';

/** YouTube category "People & Blogs": reflections for adults, not children's education. */
const PEOPLE_AND_BLOGS_CATEGORY = '22';

export interface JourneyUpload {
  url: string;
  /** ISO time it goes live; undefined = live right away. */
  publishAt?: string;
  /** Where it went (channel or Page name), so the owner can see it is the journey account. */
  account: string;
}

/** What the uploads need from outside, so tests can hand in fakes. */
export interface JourneyPublishDeps {
  youtube: () => Pick<youtube_v3.Youtube, 'videos' | 'channels'>;
  facebook: () => FacebookConnection | undefined;
  reel: typeof uploadReel;
  now: () => Date;
}

const defaultDeps: JourneyPublishDeps = {
  youtube: () => youtubeWrite('journey'),
  facebook: () => facebookConnection('journey'),
  reel: uploadReel,
  now: () => new Date(),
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

/** Upload the reel as a Short to the tasnie.journey channel, scheduled at the post's planned time when still ahead. */
export async function uploadJourneyToYoutube(id: string, deps: JourneyPublishDeps = defaultDeps): Promise<JourneyUpload> {
  const { post, file } = readyReel(id);
  const youtube = deps.youtube();
  const channel = (await youtube.channels.list({ part: ['snippet'], mine: true })).data.items?.[0]?.snippet?.title ?? 'channel tidak dikenal';
  const publishAt = journeyPublishAt(post.scheduledFor, loadConfig().timeZone, deps.now().toISOString());
  const snippet = journeyYoutubeSnippet(post.script);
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
  return { url: `https://www.youtube.com/shorts/${videoId}`, publishAt, account: channel };
}

/** Post the reel as a Reel on the tasnie.journey Page, scheduled at the post's planned time when far enough ahead. */
export async function postJourneyToFacebook(id: string, deps: JourneyPublishDeps = defaultDeps): Promise<JourneyUpload> {
  const { post, file } = readyReel(id);
  const conn = deps.facebook();
  if (!conn) throw new Error('Page Facebook tasnie.journey belum dihubungkan (Journey → Koneksi Akun)');
  const now = deps.now();
  const publishAt = facebookPublishTime(journeyPublishAt(post.scheduledFor, loadConfig().timeZone, now.toISOString()), now.getTime());
  const unix = publishAt ? String(Math.floor(Date.parse(publishAt) / 1000)) : undefined;
  const videoId = await deps.reel(conn, file, { title: post.script.shortTitle, description: platformCaption('facebook', post.script).text, unix });
  return { url: `https://www.facebook.com/reel/${videoId}`, publishAt, account: conn.pageName };
}

const UPLOADERS: Record<JourneyAutoPlatform, (id: string, deps?: JourneyPublishDeps) => Promise<JourneyUpload>> = {
  youtube: uploadJourneyToYoutube,
  facebook: postJourneyToFacebook,
};

/** Upload to one platform and record it on the post: posted with its link, or a note saying why it failed. */
export async function publishJourney(id: string, platform: JourneyAutoPlatform, deps: JourneyPublishDeps = defaultDeps): Promise<JourneyUpload> {
  const label = JOURNEY_PLATFORM_LABEL[platform];
  try {
    const upload = await UPLOADERS[platform](id, deps);
    const time = deps.now().toISOString();
    const when = upload.publishAt ? `terjadwal ${upload.publishAt}` : 'langsung tayang';
    updateJourneyPost(id, (p) => {
      const { posted, status } = withPlatformPosted(p.posted, platform, time, upload.url);
      p.posted = posted;
      p.status = status;
      p.note = undefined;
      p.log.push({ time, by: platform, message: `Diupload otomatis ke ${label} (${upload.account}), ${when}: ${upload.url}` });
    });
    return upload;
  } catch (error) {
    const message = `Upload otomatis ke ${label} gagal: ${error instanceof Error ? error.message : String(error)}`;
    updateJourneyPost(id, (p) => {
      p.note = message;
      p.log.push({ time: deps.now().toISOString(), by: platform, message });
    });
    throw new Error(message, { cause: error });
  }
}
