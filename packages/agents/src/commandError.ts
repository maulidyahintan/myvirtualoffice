// What the office tells the owner when a command fails: the raw network and login codes put in plain words, with the
// command that really fixes them. Pure, so it is unit-tested.

const OFFLINE = /ENOTFOUND|EAI_AGAIN|ECONNRESET|ETIMEDOUT|ENETUNREACH|ECONNREFUSED|socket hang up|fetch failed/;
/** Google's answer to a stored login that expired or was revoked. */
const LOGIN_EXPIRED = /invalid_grant/;
/** Journey commands that go to Google Drive, Calendar or Sheets, which share the Drive login. */
const DRIVE_COMMANDS = new Set(['journey-drive', 'journey-calendar', 'journey-sheet', 'journey-atur-ulang-sosmed']);

/** The Google login a command uses: each channel has its own, and Drive another. */
function loginOf(command: string | undefined): { name: string; script: string } {
  if (command && DRIVE_COMMANDS.has(command)) return { name: 'Google Drive', script: 'auth:drive' };
  if (command?.startsWith('journey')) return { name: 'YouTube Tasnie Journey', script: 'auth:youtube-journey' };
  return { name: 'YouTube Tasnie Kids', script: 'auth:youtube' };
}

/** The message for the owner about an error a command stopped on. */
export function commandErrorMessage(message: string, command?: string): string {
  // the Mac was offline or DNS failed for a moment (Wi-Fi switch, waking from sleep, VPN): nothing was sent
  const offline = OFFLINE.exec(message)?.[0];
  if (offline) {
    return `Koneksi internet terputus saat menghubungi server (${offline}). Belum ada yang terkirim. Cek internet, lalu tekan "Kembalikan ke langkah terakhir yang berhasil" dan ulangi.`;
  }
  if (LOGIN_EXPIRED.test(message)) {
    const { name, script } = loginOf(command);
    return (
      `Login ${name} kedaluwarsa atau dicabut (invalid_grant). Hubungkan ulang: jalankan \`npm run ${script}\`, lalu ulangi. ` +
      'Supaya tidak terulang tiap 7 hari, ubah aplikasi OAuth di Google Cloud Console dari "Testing" ke "In production".'
    );
  }
  return message;
}
