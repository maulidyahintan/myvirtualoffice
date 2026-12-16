import { describe, expect, it } from 'vitest';
import { systemPromptFor } from './run-agent.ts';

const read = (name: string) => `<${name}>`;
const characters = () => '<karakter>';

describe('systemPromptFor', () => {
  it("gives a children's channel agent the channel guidelines and the character guide", () => {
    expect(systemPromptFor('penulis', 'channel', read, characters)).toBe('<penulis>\n\n---\n\n<pedoman-channel>\n\n<karakter>');
  });

  it('gives a journey agent the journey guidelines and no drawn characters', () => {
    expect(systemPromptFor('journey-penulis', 'journey', read, characters)).toBe('<journey-penulis>\n\n---\n\n<pedoman-journey>');
  });
});
