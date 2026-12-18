import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import { DRIVE_TOKEN_FILE, paths } from '@kantor/shared';
import { oauthClient } from '../youtube/client.ts';

/**
 * Only the files this app makes, and calendar events (not other calendars' settings): the rest of the owner's Drive
 * and Calendar stays out of reach.
 */
export const GOOGLE_SCOPES = ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/calendar.events'];

/** Kept apart from the YouTube token: the Drive account may differ from the channel's. */
export const driveTokenFile = () => path.join(paths.secrets(), DRIVE_TOKEN_FILE);

/** The owner's Google login (Drive and Calendar), or undefined before `npm run auth:drive`. */
function googleAuth() {
  if (!fs.existsSync(driveTokenFile())) return undefined;
  const auth = oauthClient();
  auth.setCredentials(JSON.parse(fs.readFileSync(driveTokenFile(), 'utf8')));
  auth.on('tokens', (tokens) => {
    // keep the refresh token Google sends now and then
    const saved = JSON.parse(fs.readFileSync(driveTokenFile(), 'utf8'));
    fs.writeFileSync(driveTokenFile(), JSON.stringify({ ...saved, ...tokens }, null, 2));
  });
  return auth;
}

/** Drive API signed in as the owner, or undefined before `npm run auth:drive`. */
export function driveClient() {
  const auth = googleAuth();
  return auth && google.drive({ version: 'v3', auth });
}

/** Calendar API signed in as the owner, or undefined before `npm run auth:drive`. */
export function calendarClient() {
  const auth = googleAuth();
  return auth && google.calendar({ version: 'v3', auth });
}

/** Sheets API signed in as the owner, or undefined before `npm run auth:drive` (drive.file covers the sheets the app makes). */
export function sheetsClient() {
  const auth = googleAuth();
  return auth && google.sheets({ version: 'v4', auth });
}
