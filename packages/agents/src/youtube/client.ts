import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import { paths, youtubeTokenFileName, type SocialAccount } from '@kantor/shared';

export const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
];

export const REDIRECT_PORT = 5555;
export const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/oauth2callback`;

export const tokenFile = (account: SocialAccount = 'kids') => path.join(paths.secrets(), youtubeTokenFileName(account));

export function oauthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error('GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET belum diisi di .env');
  }
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, REDIRECT_URI);
}

/** Client yang sudah login ke channel kamu, atau undefined kalau belum `npm run auth:youtube` (journey: `auth:youtube-journey`). */
export function authedClient(account: SocialAccount = 'kids') {
  const file = tokenFile(account);
  if (!fs.existsSync(file)) return undefined;
  const client = oauthClient();
  client.setCredentials(JSON.parse(fs.readFileSync(file, 'utf8')));
  client.on('tokens', (t) => {
    // simpan refresh token baru bila Google mengirimkannya
    const lama = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, JSON.stringify({ ...lama, ...t }, null, 2));
  });
  return client;
}

/** YouTube Data API untuk membaca data publik (riset). */
export function youtubeRead() {
  const auth = authedClient();
  if (auth) return google.youtube({ version: 'v3', auth });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error('YOUTUBE_API_KEY belum diisi di .env');
  return google.youtube({ version: 'v3', auth: key });
}

export function youtubeWrite(account: SocialAccount = 'kids') {
  const auth = authedClient(account);
  if (!auth) throw new Error(`Channel belum terhubung. Jalankan: npm run ${account === 'journey' ? 'auth:youtube-journey' : 'auth:youtube'}`);
  return google.youtube({ version: 'v3', auth });
}

export function analytics(account: SocialAccount = 'kids') {
  const auth = authedClient(account);
  if (!auth) return undefined;
  return google.youtubeAnalytics({ version: 'v2', auth });
}
