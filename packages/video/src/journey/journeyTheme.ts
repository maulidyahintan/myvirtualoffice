import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

// tasnie.journey has its own look, apart from the children's channel: a calm dusk-to-dawn sky, a serif for the
// reflection and a clean sans for small text. Fonts are local in public/fonts (SIL OFL 1.1, free for commercial use).
const font = (family: string, file: string, weight: string, style = 'normal') =>
  loadFont({ family, url: staticFile(`fonts/${file}`), weight, style, format: 'woff2' });

font('Lora', 'lora-latin-500-normal.woff2', '500');
font('Lora', 'lora-latin-500-italic.woff2', '500', 'italic');
font('Lora', 'lora-latin-700-normal.woff2', '700');
font('Cormorant Garamond', 'cormorant-garamond-latin-600-normal.woff2', '600');
font('Plus Jakarta Sans', 'plus-jakarta-sans-latin-500-normal.woff2', '500');
font('Plus Jakarta Sans', 'plus-jakarta-sans-latin-700-normal.woff2', '700');

export const journeySerif = 'Lora, serif';
export const journeySans = '"Plus Jakarta Sans", sans-serif';
/** The display serif of the brand (logo, banners, the hook title). */
export const journeyDisplay = '"Cormorant Garamond", serif';

export const journeyColors = {
  night: '#1B2140',
  dusk: '#46385E',
  dawn: '#B97E7A',
  glow: '#F1CFA0',
  cream: '#F7F1E6',
  gold: '#D9B26F',
  muted: 'rgba(247, 241, 230, 0.72)',
} as const;

/** Text shadow that keeps cream text readable on the lighter part of the sky. */
export const journeyTextShadow = '0 2px 18px rgba(20, 18, 40, 0.45)';
