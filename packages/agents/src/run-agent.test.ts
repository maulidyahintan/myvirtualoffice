import fs from 'node:fs';
import path from 'node:path';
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

describe('journey guidelines', () => {
  const prompt = (name: string) => fs.readFileSync(path.join(import.meta.dirname, '..', 'prompts', `${name}.md`), 'utf8');

  it('ask every journey agent for plain words that still touch the heart', () => {
    expect(prompt('pedoman-journey')).toContain('Mudah dimengerti semua orang, tapi tetap menyentuh');
  });

  it('let the reviewer send back hard words', () => {
    expect(prompt('journey-reviewer')).toContain('Bahasanya langsung dipahami orang awam');
  });
});
