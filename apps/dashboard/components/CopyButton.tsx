'use client';

import { useState } from 'react';

/** Copies a text (a listing title, description, tags) to the clipboard for pasting into a marketplace. */
export function CopyButton({ text, label = 'Salin' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      // the clipboard can be blocked (e.g. not over https): the text stays visible to copy by hand
      console.warn('Salin gagal', error);
    }
  };
  return (
    <button type="button" className="sekunder kecil" onClick={copy}>
      {copied ? '✓ Tersalin' : `📋 ${label}`}
    </button>
  );
}
