import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canRecordJourney, getJourneyPost, isBusy, isOwnRecording, JOURNEY_STATUS_LABEL, type JourneyPost } from '@kantor/shared';
import { JourneyRecorder, type RecorderBeat } from '@/components/JourneyRecorder';
import { BEAT_LABEL, journeyFileUrl } from '@/lib/journeyView';

export const dynamic = 'force-dynamic';

function recorderBeats(post: JourneyPost): RecorderBeat[] {
  return (post.script?.beats ?? []).map((beat, i) => {
    const voice = post.audio?.[i];
    return {
      label: BEAT_LABEL[beat.kind],
      narration: beat.narration,
      onScreen: beat.onScreen,
      arabic: beat.arabic,
      voiceUrl: voice ? journeyFileUrl(post, voice) : undefined,
      isOwn: isOwnRecording(voice),
    };
  });
}

// The tasnie.journey recording studio: the owner voices the beats in their own voice (e.g. when the AI voice quota
// has run out), then renders the reel with them.
export default async function JourneyRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getJourneyPost(id);
  if (!post) notFound();
  const back = (
    <Link href={`/journey/${post.id}`} className="kecil">
      ← Kembali ke postingan
    </Link>
  );
  if (!canRecordJourney(post, isBusy(`journey-${post.id}`))) {
    return (
      <div className="stack">
        {back}
        <p className="muted">
          Postingan ini belum bisa direkam (status: {JOURNEY_STATUS_LABEL[post.status]}). Rekam suara bisa dipakai saat naskah menunggu diperiksa, saat
          gagal (misalnya kuota suara AI habis), atau saat video menunggu ditonton.
        </p>
      </div>
    );
  }
  return (
    <div className="stack">
      {back}
      <h1 style={{ margin: 0 }}>🎙️ Rekam suara: {post.script?.title}</h1>
      <p className="kecil muted" style={{ margin: 0 }}>
        Kuota suara AI habis? Baca sendiri tiap beat di sini. Beat yang kamu rekam memakai suaramu; setelah semua beat bersuara, klik render.
        {post.status === 'needs_script_approval' ? ' Merender dari sini juga berarti naskah & dalilnya sudah kamu setujui.' : ''}
      </p>
      <JourneyRecorder postId={post.id} beats={recorderBeats(post)} />
    </div>
  );
}
