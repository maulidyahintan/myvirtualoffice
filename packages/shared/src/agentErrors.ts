// Plain-language explanations of agent failures for the owner, next to the raw error. Pure, unit-tested.

/** The Claude usage limit ran out ("You've hit your weekly limit · resets Nov 26 at 11am (Asia/Jakarta)"). */
const USAGE_LIMIT = /hit your (?:\w+ )?limit|usage limit|rate limit/i;
const RESETS_AT = /resets ([^·\n]+?)(?:\s*\(|$|·)/i;

/** Whether an error note says the Claude usage limit ran out (the work can simply be tried again later). */
export function isUsageLimit(note: string | undefined): boolean {
  return Boolean(note && USAGE_LIMIT.test(note));
}

/** What the owner should know and do about an error note, or undefined for an error without known advice. */
export function explainAgentError(note: string | undefined): string | undefined {
  if (!note || !USAGE_LIMIT.test(note)) return undefined;
  const reset = RESETS_AT.exec(note)?.[1]?.trim();
  return [
    'Batas pemakaian Claude sedang habis, jadi agen tidak bisa bekerja. Ini bukan kesalahan di episode ini.',
    reset ? `Batasnya terisi lagi ${reset} (waktu Jakarta).` : 'Batasnya terisi lagi nanti.',
    'Setelah itu klik "Kembalikan ke langkah terakhir yang berhasil", lalu lanjutkan seperti biasa.',
  ].join(' ');
}
