import { JOURNEY_THEMES, MANUAL_IDEA_MAX_CHARS, MANUAL_IDEA_NOTES_MAX_CHARS } from '@kantor/shared';
import { SubmitButton } from '@/components/SubmitButton';
import { createJourneyIdea } from '../actions';

export const dynamic = 'force-dynamic';

export default async function JourneyManualIdeaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { galat } = await searchParams;
  return (
    <div className="stack">
      <div>
        <h1>💡 Ide renungan dari kamu</h1>
        <div className="muted">Ide masuk ke kolom Ide di dashboard. Penulis & reviewer menulis naskahnya saat kamu memilihnya, atau langsung kalau kamu centang di bawah.</div>
      </div>
      {typeof galat === 'string' ? <p className="peringatan kecil">⚠️ {galat}</p> : null}
      <form action={createJourneyIdea} className="panel form-lebar">
        <label className="penuh">
          Tema
          <input type="text" name="tema" required list="tema-journey" maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: overthinking & cemas masa depan" />
          <datalist id="tema-journey">
            {JOURNEY_THEMES.map((theme) => (
              <option key={theme} value={theme} />
            ))}
          </datalist>
        </label>
        <label className="penuh">
          Isi
          <span className="kecil muted">Tulis saja yang kamu pikirkan: masalahnya, garis besarnya, atau pesan yang ingin disampaikan. Penulis AI yang mengubahnya ke sudut pandang penonton.</span>
          <textarea
            name="isi"
            required
            rows={8}
            maxLength={MANUAL_IDEA_NOTES_MAX_CHARS}
            placeholder="contoh: banyak orang cemas soal rezeki dan masa depan anak. padahal rezeki sudah dijamin, tugas kita ikhtiar lalu tawakal. ajak untuk tenang dan berdoa."
          />
        </label>
        <label className="penuh">
          Dalil / sumber (opsional)
          <input type="text" name="dalil" maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: QS. Ath-Thalaq: 3. Kosongkan kalau mau dipilihkan penulis AI" />
        </label>
        <label className="penuh row" style={{ gap: 6 }}>
          <input type="checkbox" name="tulis" /> Langsung tulis naskahnya
        </label>
        <div className="penuh">
          <SubmitButton type="submit" teksProses="Menyimpan…">
            Simpan ide
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
