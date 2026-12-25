import { describe, expect, it } from 'vitest';
import { commandErrorMessage } from './commandError.ts';

describe('commandErrorMessage', () => {
  it.each([
    ['upload', 'npm run auth:youtube`'],
    ['journey-upload', 'npm run auth:youtube-journey`'],
    ['journey-drive', 'npm run auth:drive`'],
    [undefined, 'npm run auth:youtube`'],
  ])('names the login that expired for %s', (command, script) => {
    expect(commandErrorMessage('invalid_grant', command)).toContain(script);
  });

  it('says the internet dropped, with the code', () => {
    expect(commandErrorMessage('getaddrinfo ENOTFOUND oauth2.googleapis.com')).toMatch(/internet terputus.*\(ENOTFOUND\)/);
  });

  it('leaves any other message as it is', () => {
    expect(commandErrorMessage('Reel belum disetujui', 'journey-upload')).toBe('Reel belum disetujui');
  });
});
