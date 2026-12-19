// Facebook Page connection: the owner's Page and a Page access token, kept in data/secrets (never committed).
// Only Pages can be posted to by apps; personal profiles (also in professional mode) cannot.
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, paths, writeJsonAtomic } from './store.ts';
import type { Episode } from './types.ts';

/** Graph API version used for every call (override with FACEBOOK_GRAPH_VERSION when Meta retires it). */
export const GRAPH_VERSION = process.env.FACEBOOK_GRAPH_VERSION || 'v23.0';
export const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

export interface FacebookConnection {
  pageId: string;
  pageName: string;
  /** Page access token derived from a long-lived user token: does not expire */
  pageToken: string;
  connectedAt: string;
}

/** Which brand's social accounts: the children's channel or tasnie.journey, each connected separately. */
export type SocialAccount = 'kids' | 'journey';

/** File in data/secrets holding a brand's Page connection. */
export function facebookConnectionFileName(account: SocialAccount): string {
  return account === 'journey' ? 'facebook-journey.json' : 'facebook.json';
}

/** File in data/secrets holding a brand's YouTube login (one Google account may hold both channels). */
export function youtubeTokenFileName(account: SocialAccount): string {
  return account === 'journey' ? 'youtube-journey-token.json' : 'youtube-token.json';
}

/** Whether the brand's YouTube channel is logged in (npm run auth:youtube / auth:youtube-journey). */
export function isYoutubeConnected(account: SocialAccount): boolean {
  return fs.existsSync(path.join(paths.secrets(), youtubeTokenFileName(account)));
}

const connectionFile = (account: SocialAccount) => path.join(paths.secrets(), facebookConnectionFileName(account));

export function facebookConnection(account: SocialAccount = 'kids'): FacebookConnection | undefined {
  try {
    return JSON.parse(fs.readFileSync(connectionFile(account), 'utf8')) as FacebookConnection;
  } catch {
    return undefined;
  }
}

export function disconnectFacebook(account: SocialAccount = 'kids') {
  fs.rmSync(connectionFile(account), { force: true });
}

/** GET/POST a Graph API URL and return its JSON, throwing Meta's own error message on failure. */
export async function graphFetch<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } } & T;
  if (!res.ok || body.error) throw new Error(`Facebook: ${body.error?.message ?? `HTTP ${res.status}`}`);
  return body;
}

/**
 * Connect the Page: exchange the short-lived user token from Graph API Explorer for a long-lived one, then
 * take that Page's token from /me/accounts (a Page token from a long-lived user token never expires).
 * `page` is the Page id (or empty when the account manages a single Page).
 */
export async function connectFacebook(opts: { appId: string; appSecret: string; userToken: string; page?: string; account?: SocialAccount }): Promise<FacebookConnection> {
  const q = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: opts.appId,
    client_secret: opts.appSecret,
    fb_exchange_token: opts.userToken,
  });
  const { access_token: longToken } = await graphFetch<{ access_token: string }>(`${GRAPH}/oauth/access_token?${q}`);
  const { data } = await graphFetch<{ data: { id: string; name: string; access_token: string; tasks?: string[] }[] }>(
    `${GRAPH}/me/accounts?${new URLSearchParams({ fields: 'id,name,access_token,tasks', access_token: longToken })}`,
  );
  const wanted = opts.page?.match(/\d{6,}/)?.[0];
  const page = wanted ? data.find((p) => p.id === wanted) : data.length === 1 ? data[0] : undefined;
  if (!page) {
    const names = data.map((p) => `${p.name} (${p.id})`).join(', ') || 'tidak ada';
    throw new Error(
      wanted
        ? `Page ${wanted} tidak ditemukan di akun ini. Page yang bisa diakses: ${names}. Saat membuat token, pastikan Page itu dicentang.`
        : `Akun ini mengelola beberapa Page (${names}); isi ID Page yang dipakai.`,
    );
  }
  if (page.tasks && !page.tasks.includes('CREATE_CONTENT')) throw new Error(`Akun ini tidak punya izin membuat konten di Page "${page.name}"`);
  const conn: FacebookConnection = { pageId: page.id, pageName: page.name, pageToken: page.access_token, connectedAt: new Date().toISOString() };
  ensureDir(paths.secrets());
  writeJsonAtomic(connectionFile(opts.account ?? 'kids'), conn);
  return conn;
}

/**
 * Uploaded to YouTube with a publish time still ahead, but not yet on the connected Facebook Page. Private
 * uploads (no publish time) are left out: they are not meant to be public yet.
 */
/** On the Facebook Page: not yet, posted, or posted again by the owner after it aired. */
export type FacebookState = 'none' | 'posted' | 'reposted';

export function facebookState(ep: Pick<Episode, 'facebook' | 'facebookReposts'>): FacebookState {
  if (ep.facebookReposts?.length) return 'reposted';
  return ep.facebook?.videoId ? 'posted' : 'none';
}

/** Whether the Facebook post has aired: posted right away, or its scheduled time has passed. */
export function isLiveOnFacebook(ep: Pick<Episode, 'facebook'>, now: Date = new Date()): boolean {
  if (!ep.facebook?.videoId) return false;
  return !ep.facebook.publishTime || new Date(ep.facebook.publishTime).getTime() <= now.getTime();
}

/** Where an episode is uploaded: on YouTube (scheduled or live) and/or posted to the Facebook Page. */
export function publishedPlatforms(ep: Pick<Episode, 'youtube' | 'facebook'>): { youtube: boolean; facebook: boolean } {
  return { youtube: Boolean(ep.youtube?.videoId), facebook: Boolean(ep.facebook?.videoId) };
}

const FACEBOOK_FAILURE = 'Gagal mengirim ke Facebook';

/**
 * Why the last try to post this episode to Facebook failed, or undefined when it has not failed (never
 * tried, succeeded, or still to be tried after the failure).
 */
export function lastFacebookFailure(ep: Pick<Episode, 'facebook' | 'log'>): string | undefined {
  if (ep.facebook) return undefined;
  const last = [...ep.log].reverse().find((entry) => /facebook/i.test(entry.message));
  return last?.message.startsWith(FACEBOOK_FAILURE) ? last.message.slice(FACEBOOK_FAILURE.length).replace(/^[:\s]+/, '') : undefined;
}

export function needsFacebookPost(ep: Episode, now = Date.now()): boolean {
  if (!ep.youtube?.publishTime || ep.facebook || ep.status !== 'scheduled') return false;
  return new Date(ep.youtube.publishTime).getTime() > now + 15 * 60_000;
}
