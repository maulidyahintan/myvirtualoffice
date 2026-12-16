import { MAX_VOICE_TONE_CHARS, VOICE_TONE_OPTIONS } from '@kantor/shared';

/**
 * AI voice tone of one scene: a list of ready-made tones plus a box to type another (a typed tone wins).
 * Read on the server with chosenVoiceTone(form 'nadaPilih', form 'nadaKetik').
 */
export function VoiceToneField({ value }: { value?: string }) {
  const isCustom = Boolean(value) && !(VOICE_TONE_OPTIONS as readonly string[]).includes(value!);
  return (
    <fieldset className="stack" style={{ gap: 4, border: 0, padding: 0, margin: 0 }}>
      <legend style={{ padding: 0 }}>🎙️ Nada suara AI</legend>
      <select name="nadaPilih" defaultValue={value ?? ''} aria-label="Pilih nada suara AI">
        <option value="">Biasa (suara tokoh seperti biasa)</option>
        {isCustom ? <option value={value}>{value}</option> : null}
        {VOICE_TONE_OPTIONS.map((tone) => (
          <option key={tone} value={tone}>
            {tone}
          </option>
        ))}
      </select>
      <input type="text" name="nadaKetik" maxLength={MAX_VOICE_TONE_CHARS} placeholder="atau ketik sendiri, misal: berbisik ketakutan" aria-label="Ketik nada suara AI sendiri" />
    </fieldset>
  );
}
