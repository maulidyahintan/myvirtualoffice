import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import { DRIVE_TOKEN_FILE, paths } from '@kantor/shared';
import { oauthClient } from '../youtube/client.ts';

/** Only the files this app makes: the rest of the owner's Drive stays out of reach. */
export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];

/** Kept apart from the YouTube token: the Drive account may differ from the channel's. */
export const driveTokenFile = () => path.join(paths.secrets(), DRIVE_TOKEN_FILE);

/** Drive API signed in as the owner, or undefined before `npm run auth:drive`. */
export function driveClient() {
  if (!fs.existsSync(driveTokenFile())) return undefined;
  const auth = oauthClient();
  auth.setCredentials(JSON.parse(fs.readFileSync(driveTokenFile(), 'utf8')));
  auth.on('tokens', (tokens) => {
    // keep the refresh token Google sends now and then
    const saved = JSON.parse(fs.readFileSync(driveTokenFile(), 'utf8'));
    fs.writeFileSync(driveTokenFile(), JSON.stringify({ ...saved, ...tokens }, null, 2));
  });
  return google.drive({ version: 'v3', auth });
}
