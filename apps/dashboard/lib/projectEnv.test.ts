import { describe, expect, it } from 'vitest';
import { mergeEnv } from './projectEnv';

describe('mergeEnv', () => {
  it('reads the .env text, quotes and comments included', () => {
    expect(mergeEnv('# note\nFIRST="one"\nSECOND=two\n', {})).toEqual({ FIRST: 'one', SECOND: 'two' });
  });

  it('prefers the running process, unless its value is empty', () => {
    expect(mergeEnv('FIRST=file\nSECOND=file', { FIRST: 'process', SECOND: ' ' })).toEqual({ FIRST: 'process', SECOND: 'file' });
  });
});
