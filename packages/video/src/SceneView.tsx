import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Action, BackgroundVideo, Scene as AdeganData, Character as KarakterId } from '@kantor/shared/types';
import { VideoBackdrop } from './backgrounds/VideoBackdrop';
import { Backdrop, DARK_BACKGROUNDS, STORM_BACKGROUNDS } from './backgrounds/Backdrop';
import { LightningCuesProvider, lightningAt } from './backgrounds/LightningCues';
import { activeActions, didEarlier, expressionAt, hasTimedActions, timeActions } from '@kantor/shared/sceneTimeline';
import { alignedLineStarts, phraseLocator, type SpeechAlignment } from '@kantor/shared/speechAlignment';
import { SPEECH_BREATH_SECONDS as BREATH_SECONDS, SUBTITLE_MAX_WORDS, subtitleLines, subtitleStarts } from '@kantor/shared/subtitleTiming';
import { MochiFall } from './characters/MochiFall';
import { HugArms } from './characters/HugArm';
import { isSadLike } from './characters/emotion';
import { actionBeat, beatShots, moodBeat } from './camera/beatShots';
import { IllustrationLayer } from './illustration/IllustrationLayer';
import { CutawayLayer } from './camera/CutawayLayer';
import { prayerCardLayout } from './arabicText';
import { BlackoutLayer } from './camera/BlackoutLayer';
import { framePairs, pairShiftToFit } from './camera/pairFraming';
import { BeesAboveCharacters } from './backgrounds/Bees';
import { blackoutDarkness, lightPool } from './camera/blackout';
import { cutawayWindows } from './camera/cutaways';
import { MOTHER_KNEEL_DROP } from './characters/Mother';
import { MOTHER_RIG_HEIGHT, TOWEL_CHILD_OFFSET_RIG } from './characters/towelMotion';
import { SHOULDERS_CHILD_OFFSET_RIG } from './characters/holdingShoulders';
import { CHECK_CHILD_OFFSET_RIG } from './characters/checkingHands';
import { FOREHEAD_CHILD_OFFSET_RIG } from './characters/foreheadCheck';
import { MEDICINE_CHILD_OFFSET_RIG } from './characters/givingMedicine';
import { TOOTHBRUSH_CHILD_OFFSET_RIG } from './characters/washingToothbrush';
import { approach, bedClimbY, childApproachGoal, hugArmAims } from './characters/interactions';
import { handshakePair } from './characters/shakingHands';
import { armHoldPair } from './characters/holdingFriendsArm';
import { actionLeader, actionShown, drawOrder, mochiLeavesRow, rowAtStart, stageInteractions } from './characters/staging';
import { FRONT_DOOR, FrontDoor } from './backgrounds/HouseFront';
import { DOOR_STANCE_X, doorOpen, doorReach, placeAroundDoor } from './backgrounds/door';
import { DESK_PICTURE_SHIFT_X, DRAWN_UNDER_DESK } from './characters/duckingUnderDesk';
import { TUG_PICTURE_SHIFT_X } from './characters/tuggingDress';
import { Foreground } from './backgrounds/Foreground';
import { ScenePropsLayer } from './props/SceneProps';
import { CharacterFigure, CHARACTER_SCALE, type Entrance } from './characters/CharacterFigure';
import { CharacterLightContext } from './characters/PaintedShading';
import { characterLight } from './characters/characterLight';
import { noiseS } from './characters/motion';
import { ExpressionEffect } from './Effects';
import { arabicFont, titleFont, textFont, warna } from './theme';

const W = 1920;
const H = 1080;
const LANTAI = 890;
const TINGGI_DASAR = 560;

/** Seconds Mochi sleeps before the pillow drops (action 'falling'). */
const FALL_DELAY_SECONDS = 1.2;
/** A child hugging its knees sits this far left of the bed's foot, on the mattress. */
const BED_SEAT_OFFSET = { x: -270, y: 15 };
/** Mother's hug: the child stands this far to her right, in front of her. */
const HUG_OFFSET_X = 130;
/** Mochi stops this far beside the character it walks up to (further from a child wrapped in a blanket). */
const APPROACH_GAP_X = 170;
const BLANKET_APPROACH_GAP_X = 300;
/** Frames into the scene before Mochi starts walking. */
const APPROACH_DELAY_FRAMES = 12;
/** Where a flashlight shines from in a power cut: in Mother's hand, else on the table of the room. */
const FLASHLIGHT_FROM_MOTHER = { x: 70, y: 150 };
const FLASHLIGHT_SPOT: Partial<Record<AdeganData['background'], { x: number; y: number }>> = {
  'bedroom-night': { x: 1050, y: 660 },
  'bedroom-storm': { x: 1050, y: 660 },
  'living-room': { x: 1450, y: 620 },
};
const DEFAULT_FLASHLIGHT_SPOT = { x: 1400, y: 620 };
/** A cutaway without an end shows its place this long (seconds). */
const DEFAULT_CUTAWAY_SECONDS = 4;
/** Actions done sitting or lying down: such a character does not walk into the scene. */
const SITTING_ACTIONS: readonly Action[] = ['hugging-knees', 'hiding-under-blanket', 'sleeping-in-bed', 'falling-asleep', 'lying-on-right-side', 'rolling-in-bed', 'stacking-blocks', 'grooming-tail', 'drawing-with-crayon', 'sitting-on-swing', 'yawning-wide', 'watching-tv-hugging-pillow', 'writing-schedule', 'ducking-under-desk', 'eating-rice-right-hand', 'holding-paper-boat', 'sliding-down-slide', 'wiping-hands-with-napkin'];
/** A child diving from the floor onto the bed: frames in the air and height of the leap. */
const DIVE_FRAMES = 14;
const DIVE_ARC_HEIGHT = 150;
/** The right-hand end of the bed, measured from the spot where Mochi sleeps at its foot. */
const BED_END_OFFSET_X = 130;
/** Frames into the scene before the front door is opened. */
const DOOR_DELAY_FRAMES = 8;
/** Strongest white-out of the whole frame during a lightning flash. */
const LIGHTNING_OVERLAY_OPACITY = 0.28;

/** Ujung kasur (tengah-bawah tempat Mochi berbaring) di latar yang punya tempat tidur. */
const UJUNG_KASUR: Partial<Record<AdeganData['background'], { x: number; y: number }>> = {
  'bedroom-night': { x: 790, y: 640 },
  'bedroom-storm': { x: 790, y: 640 },
};

/**
 * Mochi berjalan memutari kaki tokoh (±7 detik sekali putaran): di depan kaki ia lebih besar & lebih
 * rendah, di belakang lebih kecil & tertutup tokoh; berbalik badan di kedua sisi.
 */
function putaranMochi(frame: number) {
  const sudut = Math.PI / 4 + (frame / 210) * Math.PI * 2;
  const s = Math.sin(sudut);
  return { dx: Math.cos(sudut) * 170, dy: s * 18, skala: 1 + s * 0.06, depan: s > 0, hadap: Math.max(-1, Math.min(1, s * 4)) };
}

function posisiX(jumlah: number, vertikal: boolean): number[] {
  if (jumlah === 1) return [960];
  // video Shorts hanya memperlihatkan bagian tengah panggung, jadi karakter dirapatkan
  if (vertikal) return jumlah === 2 ? [860, 1080] : [800, 980, 1150];
  if (jumlah === 2) return [700, 1220];
  return [560, 960, 1360];
}

// ---------------------------------------------------------------- kamera

/**
 * Shot types. New ones: 'kejut' = snap zoom onto a face (a fright), 'miring' = tilted (dutch) angle for fear and
 * sadness, 'tinggi' = from above, making characters look small, 'fokus' = close on whoever acts at a beat.
 */
type Shot = 'lebar' | 'sedang' | 'dekat' | 'geser' | 'reaksi' | 'bahu' | 'rendah' | 'dorong' | 'orbit' | 'kejut' | 'miring' | 'tinggi' | 'fokus';
type RencanaShot = { shot: Shot; mulai: number; durasi: number; focus?: KarakterId };

/** Snap zoom: frames to rush in, and the camera's tilt for the dutch angle (degrees). */
const SNAP_ZOOM_FRAMES = 6;
const DUTCH_TILT_DEG = 5;

export interface Kamera {
  x: number;
  y: number;
  z: number;
}

/**
 * Batasi kamera supaya tepi panggung (1920x1080) tidak pernah terlihat.
 * `k.z` adalah faktor zoom relatif; di frame vertikal (Shorts) zoom dasarnya
 * sudah besar supaya panggung menutupi layar, jadi faktornya diperhalus.
 */
export function clampCamera(k: Kamera, fw = W, fh = H): Kamera {
  const zMin = Math.max(fw / W, fh / H);
  const z = zMin * (zMin > 1 ? Math.pow(Math.max(1, k.z), 0.35) : Math.max(1, k.z));
  const bx = fw / 2 / z;
  const by = fh / 2 / z;
  return { z, x: Math.min(W - bx, Math.max(bx, k.x)), y: Math.min(H - by, Math.max(by, k.y)) };
}

/** Transformasi CSS untuk wadah panggung berukuran 1920x1080. */
export const transformKamera = (k: Kamera, fw = W, fh = H) => `translate(${fw / 2 - k.x * k.z}px, ${fh / 2 - k.y * k.z}px) scale(${k.z})`;

/** Wadah panggung 1920x1080 (koordinat dunia) yang dilihat lewat kamera. */
export const stageStyle = (k: Kamera, fw: number, fh: number): React.CSSProperties => ({
  position: 'absolute',
  left: 0,
  top: 0,
  width: W,
  height: H,
  transformOrigin: '0 0',
  transform: transformKamera(k, fw, fh),
});

/**
 * Lensa satu shot: posisi kamera + "kedalaman" 2.5D. Latar adalah bidang di belakang yang ikut
 * berputar sedikit (putarY/putarX) dan kabur saat close-up, karakter tetap tegak di depannya,
 * dan lapisan depan (tanaman, perabot) bergeser paling cepat → kesan ruang 3D.
 */
interface Lensa {
  kam: Kamera;
  /** derajat, putar bidang latar ke kiri/kanan (kamera mengorbit) */
  putarY: number;
  /** derajat, + = kamera dari bawah (latar condong ke belakang) */
  putarX: number;
  /** px blur latar (depth of field) */
  blurLatar: number;
  /** 0..1 seberapa terlihat lapisan depan */
  depan: number;
  /** indeks karakter yang tampil besar & kabur di depan (shot dari balik bahu) */
  bahu?: number;
  /** degrees the whole picture is tilted (dutch angle) */
  putarZ?: number;
}

/**
 * Kesan bidang latar berputar (kamera mengorbit / dari bawah) tanpa transformasi 3D CSS:
 * rotateY/perspective membuat render ±5x lebih lambat, jadi didekati dengan skew + geser 2D.
 */
function bidangLatar(l: Lensa): string {
  const zoom = 1 + (Math.abs(l.putarY) + Math.abs(l.putarX)) * 0.012;
  return `translate(${-l.putarY * 7}px, ${l.putarX * 7}px) skewY(${l.putarY * 0.22}deg) scale(${zoom}, ${zoom * (1 + l.putarX * 0.008)})`;
}

interface KonteksShot {
  /** titik wajah tiap karakter */
  wajah: { x: number; y: number }[];
  /** titik tengah rombongan */
  tengah: { x: number; y: number };
  iPembicara: number;
  /** yang mendengarkan (manusia lebih dulu), -1 kalau tidak ada */
  iPendengar: number;
}

function hitungLensa(
  shot: Shot,
  t: number,
  c: KonteksShot,
  frame: number,
  fw: number,
  fh: number,
  beat: { lokal: number; fokus?: { x: number; y: number } } = { lokal: 0 },
): Lensa {
  // sedikit goyang seperti kamera dipegang tangan, sangat halus
  const gx = noiseS(frame / 70, 3) * 8;
  const gy = noiseS(frame / 80, 4) * 5;
  const bicara = c.wajah[c.iPembicara] ?? c.tengah;
  const dengar = c.wajah[c.iPendengar] ?? c.tengah;
  const arah = Math.sign(bicara.x - c.tengah.x) || 1;
  const k = (z: number, x: number, y: number) => clampCamera({ z, x: x + gx, y: y + gy }, fw, fh);
  const fokus = beat.fokus ?? bicara;
  switch (shot) {
    case 'kejut': {
      // snap zoom onto the frightened face, then a small shake
      const rush = Easing.out(Easing.cubic)(Math.min(1, beat.lokal / SNAP_ZOOM_FRAMES));
      const shake = beat.lokal < SNAP_ZOOM_FRAMES * 3 ? Math.sin(beat.lokal * 2.3) * 6 : 0;
      return { kam: k(1.05 + rush * 0.6, fokus.x + shake, fokus.y), putarY: 0, putarX: 0, blurLatar: rush * 3, depan: 0 };
    }
    case 'fokus':
      return { kam: k(1.4 + t * 0.1, fokus.x, fokus.y), putarY: (t - 0.5) * 4, putarX: 0, blurLatar: 2.5, depan: 0 };
    case 'miring':
      return { kam: k(1.28 + t * 0.08, bicara.x, bicara.y), putarY: -arah * 2, putarX: 0, blurLatar: 2, depan: 0, putarZ: -arah * DUTCH_TILT_DEG };
    case 'tinggi':
      // from above: the floor tilts towards us and the characters look small
      return { kam: k(1.14 + t * 0.06, c.tengah.x, c.tengah.y - 40), putarY: 0, putarX: -6, blurLatar: 1, depan: 0.3 };
    case 'dekat':
      return { kam: k(1.32 + t * 0.14, bicara.x, bicara.y), putarY: -arah * (2 + t * 2), putarX: 0, blurLatar: 3, depan: 0 };
    case 'reaksi':
      return { kam: k(1.38 + t * 0.08, dengar.x, dengar.y), putarY: arah * (2 + t * 2), putarX: 0, blurLatar: 3, depan: 0 };
    case 'bahu':
      // kamera di balik pendengar: pendengar besar & kabur di sisi depan, speaker tajam
      return { kam: k(1.36 + t * 0.06, bicara.x + arah * 90, bicara.y + 30), putarY: -arah * 5, putarX: 0, blurLatar: 2.5, depan: 0, bahu: c.iPendengar };
    case 'rendah':
      // dari bawah: latar condong menjauh, tokoh terlihat lebih "besar"
      return { kam: k(1.16 + t * 0.06, c.tengah.x + (bicara.x - c.tengah.x) * 0.5, c.tengah.y + 70), putarY: (t - 0.5) * 6, putarX: 7, blurLatar: 1, depan: 0.6 };
    case 'dorong': {
      // dolly-in pelan ke speaker / rombongan
      const e = Easing.inOut(Easing.cubic)(t);
      return { kam: k(1.02 + e * 0.32, c.tengah.x + (bicara.x - c.tengah.x) * e, 540 + (bicara.y - 540) * e), putarY: 0, putarX: 0, blurLatar: e * 2, depan: 1 - e };
    }
    case 'orbit':
      // kamera mengitari rombongan: latar berputar, lapisan depan menyapu cepat
      return { kam: k(1.12, c.tengah.x - 120 + t * 240, 560), putarY: 9 - t * 18, putarX: 1.5, blurLatar: 0.5, depan: 1 };
    case 'geser':
      return { kam: k(1.18, c.tengah.x - 170 + t * 340, 560), putarY: 4 - t * 8, putarX: 0, blurLatar: 0, depan: 1 };
    case 'sedang':
      return {
        kam: k(1.1 + t * 0.1, 960 + (bicara.x - 960) * (0.4 + t * 0.3), 560 + (bicara.y - 560) * 0.4),
        putarY: -arah * 2,
        putarX: 0,
        blurLatar: 1,
        depan: 0.5,
      };
    default:
      return { kam: k(1.03 + t * 0.07, 960, 540), putarY: (t - 0.5) * 5, putarX: 0, blurLatar: 0, depan: 1 };
  }
}

/** Lama minimal satu shot (detik). Shorts lebih cepat berganti, tapi tetap tenang untuk anak. */
const DETIK_SHOT = { standard: 3, short: 2.2 };
/** At most this many shots in one scene, so long scenes keep cutting. */
const MAX_SHOTS = 10;
/** A beat (something happening) gets its own shot only this long after the previous cut (seconds). */
const MIN_BEAT_SHOT_SECONDS = 1.2;

/**
 * Rencana shot satu scenes: adegan panjang dipecah jadi beberapa shot (establishing, close-up
 * speaker, reaksi pendengar, dari balik bahu, sudut bawah, orbit, dolly) supaya terasa hidup.
 */
function rencanaShot(
  data: AdeganData,
  indeks: number,
  durasi: number,
  fps: number,
  vertikal: boolean,
  c: { adaKarakter: boolean; adaPembicara: boolean; adaPendengar: boolean; latarBaru: boolean },
): RencanaShot[] {
  // shot dekat (wajah) bergantian dengan shot bergerak (memperlihatkan ruang)
  let dekat: Shot[];
  let gerak: Shot[];
  if (data.type === 'prayer' && data.prayer) dekat = gerak = ['lebar'];
  else if (!c.adaKarakter) [dekat, gerak] = [['dorong', 'lebar'], ['geser', 'orbit']];
  else if (data.type === 'question') [dekat, gerak] = [['dorong', 'dekat'], ['sedang', 'rendah']];
  else if (c.adaPembicara && c.adaPendengar)
    // layar vertikal terlalu sempit untuk shot dari balik bahu
    [dekat, gerak] = [vertikal ? ['dekat', 'reaksi'] : ['dekat', 'bahu', 'reaksi'], ['sedang', 'rendah', 'dorong', 'orbit']];
  else if (c.adaPembicara) [dekat, gerak] = [['dekat', 'rendah'], ['sedang', 'dorong', 'geser']];
  else [dekat, gerak] = [['sedang', 'rendah', 'dorong'], ['geser', 'orbit', 'lebar']];
  // the mood chooses the angles: a fright snaps in, sadness tilts and looks down, joy looks up and circles
  if (c.adaKarakter && data.type !== 'prayer') {
    if (data.expression === 'surprised') dekat = ['kejut', ...dekat];
    else if (isSadLike(data.expression)) [dekat, gerak] = [['miring', ...dekat], ['tinggi', ...gerak]];
    else if (data.expression === 'happy') gerak = ['rendah', 'orbit', ...gerak];
  }

  const per = Math.round(fps * DETIK_SHOT[vertikal ? 'short' : 'standard']);
  const jumlah = data.type === 'prayer' && data.prayer ? 1 : Math.max(1, Math.min(MAX_SHOTS, Math.floor(durasi / per)));
  const shots = Array.from({ length: jumlah }, (_, i) => {
    const k = indeks + Math.floor(i / 2);
    return i % 2 === 0 ? dekat[k % dekat.length] : gerak[k % gerak.length];
  });
  // tempat baru dibuka dengan shot lebar supaya penonton tahu sedang di mana
  // (Shorts langsung ke wajah: layar sempit & tiap detik berharga)
  if (c.latarBaru && c.adaKarakter && jumlah > 1 && !vertikal) shots.unshift('lebar'), shots.pop();
  const panjang = Math.floor(durasi / jumlah);
  return shots.map((shot, i) => ({ shot, mulai: i * panjang, durasi: i === jumlah - 1 ? durasi - i * panjang : panjang }));
}

// ---------------------------------------------------------------- text

const WARNA_PEMBICARA: Record<string, { nama: string; warna: string }> = {
  mother: { nama: 'Ibu', warna: '#E0709A' },
  mamas: { nama: 'Mamas', warna: '#3E6E9E' },
  friend: { nama: 'Ali', warna: '#2F8A63' },
  man: { nama: 'Pak Hasan', warna: '#8A5230' },
  woman: { nama: 'Bu Aminah', warna: '#2F8F89' },
  teacher: { nama: 'Bu Guru', warna: '#4F86B8' },
};

/** Subtitle ala karaoke: kata muncul satu per satu sesuai perkiraan waktu bicara. */
const Subtitle: React.FC<{ text: string; durasi: number; speaker: string; mulai: number; shifts?: (number | null)[]; alignment?: SpeechAlignment }> = ({
  text,
  durasi,
  speaker,
  mulai,
  shifts,
  alignment,
}) => {
  const { fps, width, height } = useVideoConfig();
  const vertikal = height > width;
  const frame = useCurrentFrame() - mulai;
  if (frame < 0) return null;
  // lines timed by the spoken weight of their words (punctuation pauses included) over the speech, which
  // ends a breath before the scene does; the owner's corrections move single lines
  const potongan = subtitleLines(text, SUBTITLE_MAX_WORDS[vertikal ? 'short' : 'standard']);
  const speechSeconds = Math.max(1, durasi / fps - BREATH_SECONDS);
  // a line starts where the recording says its first word, when the recording's pauses were measured
  const base = alignment ? alignedLineStarts(text, potongan, alignment) : undefined;
  const awal = subtitleStarts(potongan, speechSeconds, shifts, base).map((s) => Math.round(s * fps));
  const aktif = Math.max(0, awal.findLastIndex((start) => frame >= start));
  const awalPotongan = awal[aktif];
  const lokal = frame - awalPotongan;
  const durasiPotongan = Math.max(1, (awal[aktif + 1] ?? durasi) - awalPotongan);
  const kata = potongan[aktif].split(' ');
  const totalHuruf = kata.reduce((s, k) => s + k.length + 1, 0);
  const pop = spring({ frame: lokal, fps, config: { damping: 14, stiffness: 200 } });
  const label = WARNA_PEMBICARA[speaker];

  let hurufSampai = 0;
  return (
    // di Shorts, bagian bawah & kanan tertutup tombol YouTube, jadi subtitle dinaikkan
    <div style={{ position: 'absolute', left: vertikal ? 50 : 140, right: vertikal ? 120 : 140, bottom: vertikal ? 290 : 48, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', transform: `scale(${0.92 + pop * 0.08})` }}>
        {label ? (
          <div
            style={{
              position: 'absolute',
              top: -40,
              left: 28,
              background: label.warna,
              color: '#fff',
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 34,
              padding: '4px 24px',
              borderRadius: 999,
              boxShadow: '0 4px 0 rgba(0,0,0,0.12)',
            }}
          >
            {label.nama}
          </div>
        ) : null}
        <div
          style={{
            background: 'rgba(255, 251, 242, 0.95)',
            borderRadius: 36,
            padding: '20px 44px',
            fontFamily: textFont,
            fontWeight: 800,
            fontSize: vertikal ? 56 : 50,
            lineHeight: 1.25,
            color: warna.teksGelap,
            textAlign: 'center',
            boxShadow: '0 8px 0 rgba(0,0,0,0.08)',
            border: label ? `4px solid ${label.warna}` : '4px solid transparent',
          }}
        >
          {kata.map((k, i) => {
            const waktu = (hurufSampai / totalHuruf) * durasiPotongan * 0.9;
            hurufSampai += k.length + 1;
            const s = spring({ frame: lokal - waktu, fps, config: { damping: 12, stiffness: 220 } });
            const terucap = lokal >= waktu;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  verticalAlign: 'top',
                  marginRight: '0.28em',
                  opacity: terucap ? 1 : 0.35,
                  transform: terucap ? `translateY(${(1 - s) * 10}px) scale(${0.9 + s * 0.1})` : undefined,
                }}
              >
                {k}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const TeksLayar: React.FC<{ text: string; gelap: boolean; besar?: boolean }> = ({ text, gelap, besar }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertikal = height > width;
  const s = spring({ frame: frame - 8, fps, config: { damping: 9, stiffness: 120 } });
  const goyang = Math.sin(frame / 18) * 1.5;
  return (
    <div
      style={{
        position: 'absolute',
        top: vertikal ? (besar ? 300 : 240) : besar ? 110 : 56,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        transform: `scale(${s}) rotate(${goyang}deg)`,
        opacity: Math.min(1, s * 2),
      }}
    >
      <div
        style={{
          fontFamily: titleFont,
          fontWeight: 700,
          fontSize: besar ? 84 : 64,
          color: gelap ? '#FFF3C4' : warna.teksGelap,
          background: gelap ? 'rgba(20, 24, 60, 0.6)' : 'rgba(255,255,255,0.85)',
          padding: '12px 44px',
          borderRadius: vertikal ? 48 : 999,
          maxWidth: vertikal ? 940 : 1500,
          textAlign: 'center',
          border: `5px solid ${warna.emas}`,
          boxShadow: '0 10px 0 rgba(0,0,0,0.1)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

const KartuDoa: React.FC<{ prayer: NonNullable<AdeganData['prayer']>; title?: string }> = ({ prayer, title }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertikal = height > width;
  const masuk = spring({ frame, fps, config: { damping: 14, stiffness: 90 } });
  const melayang = Math.sin(frame / 30) * 6;
  const layout = prayerCardLayout(prayer, vertikal);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* kilau lembut di sekitar kartu */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {Array.from({ length: 10 }, (_, i) => {
          const op = 0.3 + 0.5 * Math.max(0, Math.sin(frame / 20 + i * 1.3));
          const x = 200 + ((i * 397) % 1520);
          const y = 120 + ((i * 263) % 840);
          const r = 10 + (i % 3) * 5;
          return (
            <path
              key={i}
              d={`M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`}
              fill="#FFF0B8"
              opacity={op * masuk}
            />
          );
        })}
      </svg>
      <div
        style={{
          width: vertikal ? 960 : 1400,
          background: warna.kartu,
          borderRadius: 48,
          padding: vertikal ? '48px 44px' : '56px 80px',
          border: `8px solid ${warna.emas}`,
          textAlign: 'center',
          opacity: masuk,
          transform: `translateY(${melayang + (1 - masuk) * 60}px) scale(${0.9 + masuk * 0.1})`,
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        }}
      >
        {title ? (
          <div style={{ fontFamily: titleFont, fontSize: 52, fontWeight: 700, color: '#2F6F5E', marginBottom: 20 }}>{title}</div>
        ) : null}
        <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: layout.arabicSizePx, lineHeight: 1.7, color: warna.teksGelap, fontWeight: 700 }}>
          {prayer.arabic}
        </div>
        {layout.showsLatin ? <div style={{ fontFamily: textFont, fontStyle: 'italic', fontSize: 40, color: '#5A5470', marginTop: 18 }}>{prayer.latin}</div> : null}
        {layout.showsMeaning ? (
          <div style={{ fontFamily: textFont, fontWeight: 700, fontSize: layout.meaningSizePx, color: '#2F6F5E', marginTop: 18 }}>“{prayer.meaning}”</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** "..." berdenyut pelan saat anak diberi waktu berpikir. */
const TitikBerpikir: React.FC<{ mulai: number; gelap: boolean }> = ({ mulai, gelap }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (frame < mulai) return null;
  const f = frame - mulai;
  return (
    <div style={{ position: 'absolute', top: height > width ? 560 : 300, width: '100%', display: 'flex', justifyContent: 'center', gap: 36 }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 44,
            height: 44,
            borderRadius: 99,
            background: gelap ? '#FFF3C4' : warna.emas,
            transform: `translateY(${-Math.max(0, Math.sin((f - i * 8) / 8)) * 16}px)`,
            opacity: 0.45 + 0.55 * Math.max(0, Math.sin((f - i * 8) / 8)),
          }}
        />
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- transisi

/** Bentuk transisi masuk adegan, bergantian supaya tidak monoton. */
export function transitionStyle(indeks: number, p: number): React.CSSProperties {
  if (p >= 1) return {};
  const jenis = indeks % 3;
  if (jenis === 0) return { clipPath: `circle(${p * 80}% at 50% 55%)` };
  if (jenis === 1) return { transform: `translateX(${(1 - p) * 100}%)`, boxShadow: '-30px 0 60px rgba(0,0,0,0.25)' };
  return { clipPath: `inset(0 ${(1 - p) * 100}% 0 0 round 0 80px 80px 0)` };
}

// ---------------------------------------------------------------- gerak tokoh

/**
 * Gerak tubuh tambahan supaya tokoh tidak kaku: speaker condong & sedikit maju saat menekankan
 * kata, pendengar mengangguk & condong ke speaker, Mochi berjalan-jalan kecil sambil melompat.
 */
function gerakHidup(
  id: KarakterId,
  i: number,
  frame: number,
  s: { bicara: boolean; mendengar: boolean; lihatX: number; beraksi: boolean; aksi?: Action },
): { x: number; y: number; miring: number; skala: number; lihatX?: number } {
  const f = frame + i * 53;
  // Mochi bermain: mengikuti mainannya ke kiri-kanan & sesekali menerkam
  if (id === 'mochi' && s.aksi === 'playing') {
    const p = (f % 80) / 80;
    const terkam = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) : 0;
    return { x: Math.sin(f / 45) * 40, y: -terkam * 34, miring: -terkam * 8, skala: 1 };
  }
  // tokoh yang sedang tidur/membaca/bermain tetap di tempatnya
  if (s.beraksi) return { x: 0, y: 0, miring: id === 'mochi' ? 0 : Math.sin(f / 60) * 0.8, skala: 1 };
  if (id === 'mochi') {
    // berjalan bolak-balik pelan; melompat-lompat kecil saat berpindah
    const x = noiseS(f / 110, 9 + i) * 110;
    const v = noiseS((f + 1) / 110, 9 + i) * 110 - x;
    const jalan = Math.min(1, Math.abs(v) * 2.5);
    return { x, y: -Math.abs(Math.sin(f / 5)) * 14 * jalan, miring: Math.sin(f / 5) * 3 * jalan, skala: 1, lihatX: jalan > 0.3 ? Math.sign(v) : undefined };
  }
  if (s.bicara) {
    // tekanan kalimat: condong & maju sedikit ke kamera, lalu kembali
    const tekan = Math.max(0, noiseS(f / 22, 5 + i));
    return { x: 0, y: 0, miring: Math.sin(f / 45) * 1.6 + tekan * 1.2, skala: 1 + tekan * 0.035 };
  }
  if (s.mendengar) {
    // mengangguk tiap ±2 detik & condong ke arah speaker
    const p = (f % 62) / 62;
    const angguk = p < 0.25 ? Math.sin((p / 0.25) * Math.PI * 2) : 0;
    return { x: 0, y: Math.max(0, angguk) * 6, miring: s.lihatX * 2.2 + angguk * 0.8, skala: 1 };
  }
  return { x: 0, y: 0, miring: Math.sin(f / 60) * 1, skala: 1 };
}

/** Mochi walking slowly up to someone and then standing beside them, facing the way it walked. */
const ApproachingMochi: React.FC<{
  fromX: number;
  toX: number;
  y: number;
  height: number;
  start: number;
  /** walking from the floor up onto the bed: the floor height and the bed end it hops over */
  climb?: { floorY: number; bedEdgeX: number };
}> = ({ fromX, toX, y, height, start, climb }) => {
  const frame = useCurrentFrame();
  const state = approach(frame - start, fromX, toX);
  const width = (height * 240) / 400;
  const feetY = climb ? bedClimbY(state.x, climb.bedEdgeX, climb.floorY, y) : y;
  return (
    <div
      style={{
        position: 'absolute',
        left: state.x - width / 2,
        top: feetY - height,
        transformOrigin: '50% 100%',
        // Mochi's tail is on its right: walking to the left needs no mirroring
        transform: `scaleX(${state.facing === 1 ? -1 : 1})`,
      }}
    >
      <CharacterFigure
        id="mochi"
        expression={state.step === null ? 'happy' : 'calm'}
        bicara={false}
        tinggi={height}
        offset={37}
        lihatX={-1}
        masuk="ada"
        langkah={state.step ?? undefined}
      />
    </div>
  );
};

/** A frightened child leaping from its spot on the floor onto the bed, before the blanket covers it. */
const DivingChild: React.FC<{ id: KarakterId; from: { x: number; y: number }; to: { x: number; y: number }; progress: number; height: number }> = ({
  id,
  from,
  to,
  progress,
  height,
}) => {
  const t = Math.min(1, Math.max(0, progress));
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * DIVE_ARC_HEIGHT;
  const width = (height * 240) / 400;
  return (
    <div style={{ position: 'absolute', left: x - width / 2, top: y - height, transformOrigin: '50% 60%', transform: `rotate(${-t * 20}deg)` }}>
      <CharacterFigure id={id} expression="surprised" bicara={false} tinggi={height} offset={11} lihatX={-1} masuk="ada" action="startled" actionStart={-100} />
    </div>
  );
};

/** Tokoh pendengar besar & kabur di tepi depan layar (shot dari balik bahu). */
const BahuDepan: React.FC<{ id: KarakterId; kiri: boolean; expression: AdeganData['expression']; fw: number; fh: number }> = ({ id, kiri, expression, fw, fh }) => {
  const tinggi = fh * (id === 'mochi' ? 0.8 : 1.25);
  const lebar = (tinggi * 240) / 400;
  return (
    <div
      style={{
        position: 'absolute',
        top: fh - tinggi * 0.42,
        left: kiri ? -lebar * 0.5 : fw - lebar * 0.5,
        // siluet gelap & kabur: terbaca sebagai kepala/bahu orang di depan kamera
        filter: 'blur(9px) brightness(0.45) saturate(0.6)',
        // dilihat dari belakang: dicerminkan & menghadap ke dalam
        transform: `scaleX(${kiri ? 1 : -1})`,
      }}
    >
      <CharacterFigure id={id} expression={expression} bicara={false} tinggi={tinggi} lihatX={1} masuk="ada" />
    </div>
  );
};

// ---------------------------------------------------------------- adegan

export const SceneView: React.FC<{
  data: AdeganData;
  /** total frame sequence, termasuk transisi */
  durasi: number;
  denganSubtitle: boolean;
  indeks?: number;
  /** karakter di adegan sebelumnya (yang baru muncul akan berjalan masuk) */
  sebelumnya?: KarakterId[];
  /** frame awal yang tumpang-tindih dengan adegan sebelumnya */
  transisi?: number;
  /** tempat berbeda dari adegan sebelumnya → dibuka dengan shot lebar */
  latarBaru?: boolean;
  /** one calm wide shot for the whole scene (a book illustration: everyone in view, no camera beats) */
  wideShot?: boolean;
  /** a painted Motlab background replacing the drawn one (and its drawn foreground, which would clash) */
  backgroundVideo?: BackgroundVideo;
}> = ({ data, durasi, denganSubtitle, indeks = 0, sebelumnya = [], transisi = 0, latarBaru = true, wideShot = false, backgroundVideo }) => {
  const frame = useCurrentFrame();
  const { fps, width: fw, height: fh } = useVideoConfig();
  const vertikal = fh > fw;
  // di Shorts karakter berdiri sedikit lebih tinggi supaya subtitle di bawah tidak menutupi badan
  const lantai = vertikal ? 820 : LANTAI;
  const gelap = DARK_BACKGROUNDS.includes(data.background);
  const isDoa = data.type === 'prayer' && data.prayer;
  const durasiIsi = durasi - transisi;
  // actions that change during the scene start at their words in the narration (`at`)
  const speechFrames = Math.max(1, durasiIsi - fps * BREATH_SECONDS);
  // when each phrase is spoken: from the recording's pauses when measured at render, else spread by word weight
  const cueFrame = phraseLocator(data.narration, transisi, speechFrames, fps, data.speechAlignment);
  const timed = timeActions(data.actions ?? [], data.narration, transisi, speechFrames, cueFrame);
  const sequenced = hasTimedActions(data.actions);
  const nowActions = sequenced ? activeActions(timed, frame) : timed;
  const aktif: AdeganData = sequenced ? { ...data, actions: nowActions } : data;
  const startOf = (id: KarakterId) => nowActions.find((a) => a.character === id)?.startFrame ?? 0;
  // each character's own expression (moods), changing at its words; else the scene's expression
  const ekspresi = (id: KarakterId) =>
    expressionAt(data.moods, id, frame, { narration: data.narration, expression: data.expression, speechStart: transisi, speechFrames, locate: cueFrame });
  const cutaways = cutawayWindows(
    data.cutaways ?? [],
    cueFrame,
    durasi,
    Math.round(fps * DEFAULT_CUTAWAY_SECONDS),
  );
  const lightningCues = (data.lightningAt ?? [])
    .map((words) => cueFrame(words))
    .filter((cue): cue is number => cue !== undefined);


  // Mochi bisa keluar dari barisan tokoh: tidur di ujung kasur (video biasa; di Shorts kasurnya terpotong)
  // atau berputar di kaki Mamas/Ibu
  const aksiMochi = isDoa || !data.characters.includes('mochi') ? undefined : aktif.actions?.find((a) => a.character === 'mochi')?.action;
  const bedFoot = vertikal ? undefined : UJUNG_KASUR[data.background];
  // Mochi that walked onto the bed earlier in the scene stays there, beside the child on the bed
  const mochiOnBed =
    sequenced && bedFoot && didEarlier(timed, 'mochi', 'approaching', frame)
      ? { x: bedFoot.x + BED_SEAT_OFFSET.x + BLANKET_APPROACH_GAP_X, y: bedFoot.y + 5 }
      : undefined;
  const kasur = (aksiMochi === 'sleeping' || aksiMochi === 'falling') && !vertikal ? (mochiOnBed ?? UJUNG_KASUR[data.background]) : undefined;
  // Mochi falls off the bed under a pillow: asleep for about a second (or awake on the bed, startled), then
  // lands on the floor in front of the bed
  const fall =
    kasur && aksiMochi === 'falling'
      ? { start: sequenced ? startOf('mochi') : transisi + Math.round(fps * FALL_DELAY_SECONDS), landing: { x: kasur.x - 110, y: 885 } }
      : undefined;
  const mochiStartledOnBed = aksiMochi === 'startled' && mochiOnBed ? mochiOnBed : undefined;
  // Mochi curled up at the foot of the bed, covering its head with its paws
  // Mamas ducking under the desk: the desk picture draws Mother and Mochi under it with him
  const underDesk = data.actions?.some((a) => a.character === 'mamas' && a.action === 'ducking-under-desk') ?? false;
  // Mamas tugging Mother's hem: Mother is drawn in his picture, standing at his right
  const tuggingHem = data.actions?.some((a) => a.character === 'mamas' && a.action === 'tugging-mothers-dress') ?? false;
  // ...where Mochi covers its head too, so it is not drawn on the bed as well
  const mochiCoveringOnBed = aksiMochi === 'covering-head-with-paws' && !underDesk ? (mochiOnBed ?? bedFoot) : undefined;
  const dikelilingi = aksiMochi === 'circling' ? (['mamas', 'mother'] as const).find((id) => data.characters.includes(id)) : undefined;
  // touching characters: a child on the bed, Mochi carried or walking up to someone, Mother hugging a child
  const staging = isDoa ? {} : stageInteractions(aktif, { hasBed: Boolean(bedFoot) });
  const bedSeat = staging.sitterOnBed && bedFoot ? { x: bedFoot.x + BED_SEAT_OFFSET.x, y: bedFoot.y + BED_SEAT_OFFSET.y } : undefined;
  const mochiLepas = Boolean(kasur || dikelilingi || mochiStartledOnBed || mochiCoveringOnBed || mochiLeavesRow(staging));
  // abaikan id karakter lama yang sudah tidak ada (misal dari episode sebelum konsep berubah)
  const urut = isDoa
    ? []
    : data.characters.filter(
        (id) => id in CHARACTER_SCALE && !(mochiLepas && id === 'mochi') && id !== staging.sitterOnBed && !(underDesk && DRAWN_UNDER_DESK.includes(id)) && !(tuggingHem && id === 'mother'),
      );
  const tinggiDari = (id: KarakterId) => (vertikal ? 470 : TINGGI_DASAR) * CHARACTER_SCALE[id];
  // tokoh berdiri di kanan kasur supaya Mochi yang tidur di ujungnya (atau anak yang duduk di kasur) tidak tertutup
  const kasurDipakai = kasur ?? (bedSeat ? bedFoot : undefined);
  const geserKasur = kasurDipakai && urut.length ? Math.max(0, kasurDipakai.x + 110 + (tinggiDari(urut[0]) * 240) / 400 / 2 - posisiX(urut.length, vertikal)[0]) : 0;
  // Mamas under the desk stands left of centre so the whole desk, with Mother and Mochi under it, is in the middle
  const geserMeja = (id: KarakterId) => (underDesk && id === 'mamas' ? (DESK_PICTURE_SHIFT_X * tinggiDari('mamas')) / 400 : 0);
  // Mamas tugging Mother's hem stands left of centre so he and Mother beside him are in the middle
  const geserTarik = (id: KarakterId) => (tuggingHem && id === 'mamas' ? (TUG_PICTURE_SHIFT_X * tinggiDari('mamas')) / 400 : 0);
  const xs = posisiX(urut.length, vertikal).map((x, i) => x + geserKasur - geserMeja(urut[i]) - geserTarik(urut[i]));
  // a scene whose actions change keeps everyone at the spot they started on
  const barisAwal = sequenced ? rowAtStart(data.characters.filter((id) => id in CHARACTER_SCALE), activeActions(timed, 0), { hasBed: Boolean(bedFoot) }) : [];
  const xsAwal = posisiX(barisAwal.length, vertikal);
  urut.forEach((id, i) => {
    const k = barisAwal.indexOf(id);
    if (k >= 0) xs[i] = xsAwal[k];
  });
  // a child diving onto the bed at its cue: in the air from its spot in the row to the seat on the bed
  const sitterStart = staging.sitterOnBed && sequenced ? startOf(staging.sitterOnBed) : 0;
  const sejakLoncat = frame - sitterStart;
  const sedangLoncat = sitterStart > 0 && sejakLoncat < DIVE_FRAMES;
  const loncatDari = staging.sitterOnBed ? xsAwal[barisAwal.indexOf(staging.sitterOnBed)] : undefined;
  const iIbu = urut.indexOf('mother');
  const iDipeluk = staging.hugged ? urut.indexOf(staging.hugged) : -1;
  // hugged: the child stands in front of Mother, at her right side
  if (iIbu >= 0 && iDipeluk >= 0) xs[iDipeluk] = xs[iIbu] + HUG_OFFSET_X;
  // face dried with a towel: the child stands at Mother's right, within reach of her kneeling arm
  const iDikeringkan = staging.dried ? urut.indexOf(staging.dried) : -1;
  if (iIbu >= 0 && iDikeringkan >= 0) xs[iDikeringkan] = xs[iIbu] + (TOWEL_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // shoulders held: the child stands close at Mother's right, within reach of both her kneeling arms
  const iDipegangBahu = staging.heldByShoulders ? urut.indexOf(staging.heldByShoulders) : -1;
  if (iIbu >= 0 && iDipegangBahu >= 0) xs[iDipegangBahu] = xs[iIbu] + (SHOULDERS_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // hands checked: the child stands at Mother's right, its hands lifted by her kneeling arm
  const iDiperiksa = staging.handsChecked ? urut.indexOf(staging.handsChecked) : -1;
  if (iIbu >= 0 && iDiperiksa >= 0) xs[iDiperiksa] = xs[iIbu] + (CHECK_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // forehead felt: the child stands at Mother's right, its forehead within reach of her kneeling arm
  const iDahiDiraba = staging.foreheadChecked ? urut.indexOf(staging.foreheadChecked) : -1;
  if (iIbu >= 0 && iDahiDiraba >= 0) xs[iDahiDiraba] = xs[iIbu] + (FOREHEAD_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // given medicine: the child stands at Mother's right, the spoon in her seated arm reaching its mouth
  const iDiberiObat = staging.givenMedicine ? urut.indexOf(staging.givenMedicine) : -1;
  if (iIbu >= 0 && iDiberiObat >= 0) xs[iDiberiObat] = xs[iIbu] + (MEDICINE_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // washed toothbrush handed over: the child stands at Mother's right, beside her sink
  const iTerimaSikat = staging.toothbrushReceiver ? urut.indexOf(staging.toothbrushReceiver) : -1;
  if (iIbu >= 0 && iTerimaSikat >= 0) xs[iTerimaSikat] = xs[iIbu] + (TOOTHBRUSH_CHILD_OFFSET_RIG * tinggiDari('mother')) / MOTHER_RIG_HEIGHT;
  // the child Mother touches with her own arms (towel, hands on the shoulders, hands lifted, hand on the forehead,
  // spoon, toothbrush) is drawn behind her
  const iDisentuh = [iDikeringkan, iDipegangBahu, iDiperiksa, iDahiDiraba, iDiberiObat, iTerimaSikat].find((i) => i >= 0) ?? -1;
  // on the narrow Shorts stage the child at her right could stand past its edge: move them both left
  if (iIbu >= 0 && iDisentuh >= 0) {
    const shift = pairShiftToFit(xs[iDisentuh], (tinggiDari(urut[iDisentuh]) * 240) / 400 / 2, fw);
    xs[iIbu] -= shift;
    xs[iDisentuh] -= shift;
  }
  // shaking hands: the two children stand close enough for their reaching hands to meet
  const iSalam = staging.handshakeGiver ? urut.indexOf(staging.handshakeGiver) : -1;
  const iDisalami = staging.handshakePartner ? urut.indexOf(staging.handshakePartner) : -1;
  const salaman = iSalam >= 0 && iDisalami >= 0 ? handshakePair(xs[iSalam], xs[iDisalami], { giver: tinggiDari(urut[iSalam]), partner: tinggiDari(urut[iDisalami]) }) : undefined;
  if (salaman) [xs[iSalam], xs[iDisalami]] = [salaman.giverX, salaman.partnerX];
  // holding Mamas's arm: Ali stands at Mamas's left, close enough for Mamas's stretched-back arm to reach his hands
  const iPemegang = urut.findIndex((id) => id === 'friend' && aktif.actions?.some((a) => a.character === id && a.action === 'holding-friends-arm'));
  const iDipegangLengan = iPemegang >= 0 ? urut.indexOf('mamas') : -1;
  const lenganDipegang = iPemegang >= 0 && iDipegangLengan >= 0;
  if (lenganDipegang) {
    const pasangan = armHoldPair(xs[iPemegang], xs[iDipegangLengan], tinggiDari('friend'));
    [xs[iPemegang], xs[iDipegangLengan]] = [pasangan.holderX, pasangan.heldX];
  }
  // a child walking up to someone (action 'approaching'): from its spot to beside them, legs stepping
  const jalanAnak = new Map<number, { step: number | null; facing: -1 | 1 }>();
  urut.forEach((id, i) => {
    if (id === 'mochi' || aktif.actions?.find((a) => a.character === id)?.action !== 'approaching') return;
    const goal = childApproachGoal(urut, i, xs);
    if (!goal) return;
    const state = approach(frame - startOf(id), xs[i], goal.x);
    xs[i] = state.x;
    jalanAnak.set(i, { step: state.step, facing: state.facing });
  });
  // opening the front door: the opener stands right of the door with the left arm on the handle
  const adaPintu = data.background === 'house-front';
  const iPembuka = adaPintu ? urut.findIndex((id) => aktif.actions?.some((a) => a.character === id && a.action === 'opening-door')) : -1;
  const jarakPintu = iPembuka >= 0 ? DOOR_STANCE_X[urut[iPembuka]] : undefined;
  if (iPembuka >= 0 && jarakPintu !== undefined) {
    xs[iPembuka] = FRONT_DOOR.handle.x + jarakPintu;
    // everyone else steps aside so nobody stands in front of the opener
    const lebarTokoh = (id: KarakterId) => (tinggiDari(id) * 240) / 400;
    const lainnya = urut.map((_, i) => i).filter((i) => i !== iPembuka);
    const tempat = placeAroundDoor({ x: xs[iPembuka], width: lebarTokoh(urut[iPembuka]) }, lainnya.map((i) => lebarTokoh(urut[i])), FRONT_DOOR.left);
    lainnya.forEach((i, k) => (xs[i] = tempat[k]));
  }
  const sejakPintu = frame - transisi - DOOR_DELAY_FRAMES;
  const bukaPintu = iPembuka >= 0 ? doorOpen(sejakPintu) : 0;
  // Mother is drawn before the child she hugs, so her arm can lie over the child
  // ...and drawn after the child whose face she dries, so the towel lies on the child's face
  // ...and after the child whose shoulders she holds, so her hands lie on the child's shoulders
  let urutanGambar = iDisentuh >= 0 && iIbu >= 0 ? drawOrder(urut.length, iDisentuh, iIbu) : drawOrder(urut.length, iIbu, iDipeluk);
  // ...and Ali, holding Mamas's arm, is drawn after Mamas, so his hands lie on Mamas's arm
  if (lenganDipegang && iDisentuh < 0 && iDipeluk < 0) urutanGambar = drawOrder(urut.length, iDipegangLengan, iPemegang);
  const iPembicara = urut.findIndex((id) => id === data.speaker);

  // titik wajah tiap karakter & tengah rombongan, untuk membidik kamera
  const wajah = urut.map((id, i) => ({ x: xs[i], y: lantai - tinggiDari(id) * 0.62 }));
  // Mother and the child she touches or hugs share one picture: every shot of either aims between them
  const wajahKamera = framePairs(wajah, [
    [iIbu, iDisentuh],
    [iIbu, iDipeluk],
  ]);
  const tinggiMaks = urut.length ? Math.max(...urut.map(tinggiDari)) : 0;
  const tengah = urut.length ? { x: xs.reduce((a, b) => a + b, 0) / xs.length, y: lantai - tinggiMaks * 0.55 } : { x: 960, y: 560 };
  /** Where a character's face is now: in the row, on the bed, or Mochi on the bed. */
  const titikFokus = (id: KarakterId): { x: number; y: number } => {
    const i = urut.indexOf(id);
    if (i >= 0) return wajahKamera[i];
    if (id === staging.sitterOnBed && bedSeat) return { x: bedSeat.x, y: bedSeat.y - tinggiDari(id) * 0.55 };
    const mochiSpot = id === 'mochi' ? (mochiOnBed ?? kasur ?? mochiCoveringOnBed) : undefined;
    if (mochiSpot) return { x: mochiSpot.x, y: mochiSpot.y - tinggiDari('mochi') * 0.45 };
    return tengah;
  };
  // a character whose expression changes at its words is a beat too
  const moodBeats = (data.moods ?? [])
    .filter((m) => m.at && data.characters.includes(m.character))
    .map((m) => ({ mood: m, frame: cueFrame(m.at ?? '') }))
    .filter((m): m is { mood: typeof m.mood; frame: number } => m.frame !== undefined && m.frame > 0)
    .map((m) => moodBeat(m.mood.expression, m.frame, m.mood.character));
  // pendengar: tokoh manusia selain speaker (Mochi kalau hanya dia)
  const lain = urut.map((_, i) => i).filter((i) => i !== iPembicara);
  const iPendengar = iPembicara >= 0 ? (lain.find((i) => urut[i] !== 'mochi') ?? lain[0] ?? -1) : -1;
  const adaYangBaru = urut.some((id) => !sebelumnya.includes(id));

  const rencana = rencanaShot(data, indeks, durasi, fps, vertikal, {
    adaKarakter: urut.length > 0,
    adaPembicara: iPembicara >= 0,
    adaPendengar: iPendengar >= 0,
    latarBaru,
  });
  // things happening in order: a cut at every beat (a fright snaps in, a move stays wide, else close on the actor)
  if (sequenced || moodBeats.length) {
    const beats = [
      ...timed.filter((a) => a.at && a.startFrame > 0).map((a) => actionBeat(a.action, a.startFrame, a.character)),
      ...moodBeats,
    ];
    rencana.splice(0, rencana.length, ...beatShots(beats, durasi, Math.round(fps * MIN_BEAT_SHOT_SECONDS), Math.round(fps * DETIK_SHOT.standard)));
  } else if (fall) {
    // the whole fall must stay in view: one wide shot for the scene
    rencana.splice(0, rencana.length, { shot: 'lebar', mulai: 0, durasi });
  }
  // under the desk all three must stay in view, so the camera keeps the whole desk
  if (wideShot || underDesk) rencana.splice(0, rencana.length, { shot: 'lebar', mulai: 0, durasi });
  // karakter yang baru berjalan masuk harus terlihat: jangan buka dengan close-up
  if (adaYangBaru && ['dekat', 'reaksi', 'bahu'].includes(rencana[0].shot)) rencana[0].shot = 'sedang';
  const iShot = Math.max(0, rencana.findLastIndex((r) => frame >= r.mulai));
  const sekarang = rencana[iShot];
  const t = interpolate(frame - sekarang.mulai, [0, sekarang.durasi], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  const lensa = hitungLensa(sekarang.shot, t, { wajah: wajahKamera, tengah, iPembicara, iPendengar }, frame, fw, fh, {
    lokal: frame - sekarang.mulai,
    fokus: sekarang.focus ? titikFokus(sekarang.focus) : undefined,
  });
  const kam = lensa.kam;
  // a power cut: the room goes dark at its words, and a flashlight lights a warm pool near Mother (or the table)
  const blackoutStart = data.blackout ? (data.blackout.at ? (cueFrame(data.blackout.at) ?? 0) : 0) : undefined;
  const darkness = blackoutStart === undefined || isDoa ? 0 : blackoutDarkness(frame, blackoutStart);
  const lightStart = data.blackout?.flashlightAt
    ? cueFrame(data.blackout.flashlightAt)
    : data.blackout?.flashlight
      ? 0
      : undefined;
  const iSenter = urut.indexOf('mother');
  const lightStage =
    iSenter >= 0 ? { x: wajah[iSenter].x + FLASHLIGHT_FROM_MOTHER.x, y: wajah[iSenter].y + FLASHLIGHT_FROM_MOTHER.y } : (FLASHLIGHT_SPOT[data.background] ?? DEFAULT_FLASHLIGHT_SPOT);
  const lightScreen = { x: fw / 2 + (lightStage.x - kam.x) * kam.z, y: fh / 2 + (lightStage.y - kam.y) * kam.z };
  // hentakan kecil saat pindah shot (cut), supaya potongan terasa hidup tapi tidak mengagetkan
  const hentak = iShot > 0 ? 1 + 0.025 * Math.max(0, 1 - (frame - sekarang.mulai) / 8) : 1;

  // latar bergerak lebih sedikit dari karakter → kesan kedalaman (parallax)
  const zDasar = Math.max(fw / W, fh / H);
  const zRel = kam.z / zDasar;
  const kamLatar = clampCamera({ z: 1 + (zRel - 1) * 0.75, x: 960 + (kam.x - 960) * 0.75, y: 540 + (kam.y - 540) * 0.75 }, fw, fh);
  // clampCamera() memperhalus zoom di frame vertikal; latar tidak perlu dihaluskan dua kali
  if (zDasar > 1) kamLatar.z = Math.max(zDasar, kamLatar.z);
  // lapisan depan bergerak lebih cepat dari karakter
  const kamDepan = { z: kam.z * 1.12, x: 960 + (kam.x - 960) * 1.35, y: kam.y };

  const pTransisi = transisi > 0 ? interpolate(frame, [0, transisi], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }) : 1;

  const propertiAdegan = (lapisan: 'bawah' | 'belakang') =>
    isDoa ? null : (
      <ScenePropsLayer
        props={data.props ?? []}
        actions={aktif.actions ?? []}
        urut={urut}
        xs={xs}
        lantai={lantai}
        skala={((vertikal ? 470 : TINGGI_DASAR) / 400) * 1.15}
        vertikal={vertikal}
        lapisan={lapisan}
      />
    );

  const mochiKeliling = (xTokoh: number) => {
    const p = putaranMochi(frame);
    const tinggi = tinggiDari('mochi');
    const lebar = (tinggi * 240) / 400;
    return {
      depan: p.depan,
      el: (
        <div
          key="mochi-keliling"
          style={{
            position: 'absolute',
            left: xTokoh + p.dx - lebar / 2,
            top: lantai - tinggi + p.dy,
            transformOrigin: '50% 100%',
            // ekor Mochi di kanan badan: berjalan ke kiri = tidak dicerminkan
            transform: `scale(${p.hadap * p.skala}, ${p.skala})`,
          }}
        >
          <CharacterFigure id="mochi" expression={isSadLike(data.expression) ? 'calm' : 'happy'} bicara={false} tinggi={tinggi} offset={37} lihatX={-1} masuk="ada" langkah={frame * 0.6} />
        </div>
      ),
    };
  };

  /** Where Mother's two arms go around the hugged child (she kneels to the child's height). */
  const titikPelukan = (iMother: number, iChild: number) => {
    const motherHeight = tinggiDari('mother');
    const aims = hugArmAims({ x: xs[iMother], height: motherHeight, drop: MOTHER_KNEEL_DROP }, { x: xs[iChild], height: tinggiDari(urut[iChild]) }, lantai);
    return { ...aims, motherHeight };
  };

  // Mochi walking up to someone standing in the row: in from the side and stopping beside them
  const iTujuan = staging.approachTarget && staging.approachTarget !== staging.sitterOnBed ? urut.indexOf(staging.approachTarget) : -1;
  const sisiDatang = iTujuan >= 0 && xs[iTujuan] < W / 2 ? 1 : -1;
  const mochiMendekat =
    iTujuan >= 0 ? { fromX: xs[iTujuan] + sisiDatang * (APPROACH_GAP_X + 650), toX: xs[iTujuan] + sisiDatang * APPROACH_GAP_X } : undefined;

  // siapa yang diberi efek expression: speaker, atau tokoh manusia pertama
  const iEfek = iPembicara >= 0 ? iPembicara : urut.findIndex((id) => id !== 'mochi');
  // no hearts or sparkles over someone shouting or frightened: the action already shows the feeling
  const aksiEfek = iEfek >= 0 ? aktif.actions?.find((a) => a.character === urut[iEfek])?.action : undefined;
  const efekTampil = iEfek >= 0 && aksiEfek !== 'shouting' && aksiEfek !== 'startled';

  return (
    <LightningCuesProvider cues={lightningCues}>
    <CharacterLightContext.Provider value={characterLight(data.background)}>
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden', ...transitionStyle(indeks, pTransisi) }}>
      <AbsoluteFill style={{ transform: `scale(${hentak * (lensa.putarZ ? 1.08 : 1)}) rotate(${lensa.putarZ ?? 0}deg)` }}>
        {/* background: bidang belakang yang ikut berputar sedikit & kabur saat close-up (2.5D) */}
        <AbsoluteFill
          style={{
            transform: bidangLatar(lensa),
            filter: lensa.blurLatar > 0.2 && !isDoa ? `blur(${lensa.blurLatar}px)` : undefined,
          }}
        >
          <div style={stageStyle(kamLatar, fw, fh)}>
            {backgroundVideo ? <VideoBackdrop video={backgroundVideo} /> : <Backdrop id={data.background} />}
            {adaPintu ? <FrontDoor open={bukaPintu} /> : null}
            {/* Mochi di kasur ikut bidang latar, supaya tidak bergeser dari kasurnya saat kamera bergerak */}
            {fall && kasur ? (
              <MochiFall height={tinggiDari('mochi')} from={kasur} to={fall.landing} start={fall.start} awake={Boolean(mochiOnBed)} />
            ) : kasur ? (
              <div style={{ position: 'absolute', left: kasur.x - (tinggiDari('mochi') * 240) / 400 / 2, top: kasur.y - tinggiDari('mochi') }}>
                <CharacterFigure id="mochi" expression="calm" bicara={false} tinggi={tinggiDari('mochi')} offset={37} masuk="ada" action="sleeping" />
              </div>
            ) : null}
            {mochiStartledOnBed ? (
              <div style={{ position: 'absolute', left: mochiStartledOnBed.x - (tinggiDari('mochi') * 240) / 400 / 2, top: mochiStartledOnBed.y - tinggiDari('mochi') }}>
                <CharacterFigure id="mochi" expression="surprised" bicara={false} tinggi={tinggiDari('mochi')} offset={37} lihatX={1} masuk="ada" action="startled" actionStart={startOf('mochi')} />
              </div>
            ) : null}
            {mochiCoveringOnBed ? (
              <div style={{ position: 'absolute', left: mochiCoveringOnBed.x - (tinggiDari('mochi') * 240) / 400 / 2, top: mochiCoveringOnBed.y - tinggiDari('mochi') }}>
                <CharacterFigure id="mochi" expression="calm" bicara={false} tinggi={tinggiDari('mochi')} offset={37} masuk="ada" action="covering-head-with-paws" actionStart={startOf('mochi')} />
              </div>
            ) : null}
            {bedSeat && staging.sitterOnBed && sedangLoncat && loncatDari !== undefined ? (
              <DivingChild
                id={staging.sitterOnBed}
                from={{ x: loncatDari, y: lantai }}
                to={bedSeat}
                progress={sejakLoncat / DIVE_FRAMES}
                height={tinggiDari(staging.sitterOnBed)}
              />
            ) : null}
            {bedSeat && staging.sitterOnBed && !sedangLoncat ? (
              <div style={{ position: 'absolute', left: bedSeat.x - (tinggiDari(staging.sitterOnBed) * 240) / 400 / 2, top: bedSeat.y - tinggiDari(staging.sitterOnBed) }}>
                <CharacterFigure
                  id={staging.sitterOnBed}
                  expression={ekspresi(staging.sitterOnBed)}
                  bicara={data.speaker === staging.sitterOnBed}
                  tinggi={tinggiDari(staging.sitterOnBed)}
                  offset={11}
                  masuk="ada"
                  action={aktif.actions?.find((a) => a.character === staging.sitterOnBed)?.action}
                  actionStart={sitterStart + (sitterStart > 0 ? DIVE_FRAMES : 0)}
                  carriedCat={staging.carrier === staging.sitterOnBed ? staging.carriedCat : undefined}
                />
              </div>
            ) : null}
            {bedSeat && bedFoot && staging.approachTarget === staging.sitterOnBed && staging.sitterOnBed ? (
              <ApproachingMochi
                fromX={sequenced ? (xsAwal[barisAwal.indexOf('mochi')] ?? bedFoot.x + 100) : bedFoot.x + 100}
                toX={bedSeat.x + (aktif.actions?.some((a) => a.action === 'hiding-under-blanket') ? BLANKET_APPROACH_GAP_X : APPROACH_GAP_X)}
                y={bedFoot.y + 5}
                // in a scene with cues Mochi comes from its spot on the floor and hops onto the bed
                climb={sequenced ? { floorY: lantai, bedEdgeX: bedFoot.x + BED_END_OFFSET_X } : undefined}
                height={tinggiDari('mochi')}
                start={sequenced ? startOf('mochi') : transisi + APPROACH_DELAY_FRAMES}
              />
            ) : null}
          </div>
        </AbsoluteFill>

        {isDoa ? <AbsoluteFill style={{ backgroundColor: 'rgba(20,20,40,0.35)' }} /> : null}

        <div style={stageStyle(kam, fw, fh)}>
          {propertiAdegan('bawah')}
          {propertiAdegan('belakang')}
          {urutanGambar.map((i) => {
            const id: KarakterId = urut[i];
            const keliling = dikelilingi === id ? mochiKeliling(xs[i]) : null;
            const tinggi = tinggiDari(id);
            const lebar = (tinggi * 240) / 400;
            // yang mendengarkan menoleh ke speaker; speaker menatap penonton
            let lihatX = iPembicara >= 0 && iPembicara !== i ? Math.sign(xs[iPembicara] - xs[i]) : 0;
            // di Shorts karakter langsung muncul (berjalan masuk terlalu lama untuk video < 60 detik)
            const dalamPelukan = Boolean(staging.hugged) && (id === 'mother' || id === staging.hugged);
            // Mother and the child whose face she dries are already together and keep still too
            // ...and so do Mother and the child whose shoulders she holds
            const disentuh =
              (Boolean(staging.dried) && (id === 'mother' || id === staging.dried)) ||
              (Boolean(staging.heldByShoulders) && (id === 'mother' || id === staging.heldByShoulders)) ||
              (Boolean(staging.handsChecked) && (id === 'mother' || id === staging.handsChecked)) ||
              (Boolean(staging.givenMedicine) && (id === 'mother' || id === staging.givenMedicine)) ||
              (Boolean(staging.toothbrushReceiver) && (id === 'mother' || id === staging.toothbrushReceiver));
            // the child whose hands Mother checks moves its arms with her, in step with her action
            const diperiksa = id === staging.handsChecked && iIbu >= 0;
            // someone sitting (hugging the knees, under a blanket) is already there instead of walking in
            const duduk = SITTING_ACTIONS.includes(aktif.actions?.find((a) => a.character === id)?.action ?? 'holding');
            // the two children shaking hands already stand together and move as one pair
            const bersalaman = Boolean(salaman) && (i === iSalam || i === iDisalami);
            const sisiSalam = i === iDisalami ? salaman?.partnerSide : salaman?.side;
            // ...and so do Ali and Mamas, whose arm he holds
            const memegangLengan = lenganDipegang && (i === iPemegang || i === iDipegangLengan);
            const masuk: Entrance = sebelumnya.includes(id) || dalamPelukan || disentuh || bersalaman || memegangLengan || i === iPembuka || duduk ? 'ada' : vertikal || xs[i] === 960 ? 'muncul' : xs[i] < 960 ? 'kiri' : 'kanan';
            const aksiIni = aktif.actions?.find((a) => a.character === id);
            const gaya = gerakHidup(id, i, frame, {
              bicara: data.speaker === id,
              mendengar: i !== iPembicara && iPembicara >= 0,
              lihatX,
              // the hug pair stays still, so Mother's arm stays on the child's shoulders
              beraksi: (!!aksiIni && aksiIni.action !== 'circling') || dalamPelukan || disentuh || bersalaman || memegangLengan,
              aksi: aksiIni?.action,
            });
            if (gaya.lihatX !== undefined) lihatX = gaya.lihatX;
            // the one opening the door looks at it; someone shouting calls out towards the window; a walking child
            // looks where it goes
            if (i === iPembuka) lihatX = -1;
            if (jalanAnak.has(i)) lihatX = jalanAnak.get(i)!.facing;
            if (aksiIni?.action === 'shouting') lihatX = 1;
            // Mother points her flashlight at Mamas, so she turns towards him
            const iMamas = urut.indexOf('mamas');
            if (aksiIni?.action === 'turning-on-flashlight' && iMamas >= 0 && iMamas !== i) lihatX = Math.sign(xs[iMamas] - xs[i]);
            // Mochi grooming its tail glances sideways at Mamas
            if (aksiIni?.action === 'grooming-tail' && iMamas >= 0 && iMamas !== i) lihatX = Math.sign(xs[iMamas] - xs[i]);
            // Mamas waving goodbye faces Ali
            const iAli = urut.indexOf('friend');
            if (aksiIni?.action === 'waving-goodbye' && iAli >= 0 && iAli !== i) lihatX = Math.sign(xs[iAli] - xs[i]);
            // Mamas drawing his schedule turns to Mother beside him now and then
            if (aksiIni?.action === 'writing-schedule' && iIbu >= 0 && iIbu !== i) lihatX = Math.sign(xs[iIbu] - xs[i]);
            // Mother and the child whose face she dries (or whose shoulders she holds) look at each other (the child
            // stands at her right)
            if (disentuh) lihatX = id === 'mother' ? 1 : -1;
            return (
              <React.Fragment key={id}>
              {keliling && !keliling.depan ? keliling.el : null}
              {/* the arm around the child's back is drawn behind the child */}
              {id === staging.hugged && iIbu >= 0 ? <HugArms {...titikPelukan(iIbu, i)} layer="behind" /> : null}
              <div
                style={{
                  position: 'absolute',
                  left: xs[i] - lebar / 2,
                  top: lantai - tinggi,
                  transformOrigin: '50% 100%',
                  transform: `translate(${gaya.x}px, ${gaya.y}px) rotate(${gaya.miring}deg) scale(${gaya.skala})`,
                  // shot dari balik bahu: pendengar sudah tampil di lapisan depan
                  opacity: lensa.bahu === i ? 0 : 1,
                }}
              >
                <CharacterFigure
                  id={id}
                  expression={ekspresi(id)}
                  bicara={data.speaker === id}
                  tinggi={tinggi}
                  offset={i * 37}
                  lihatX={lihatX}
                  masuk={masuk}
                  action={actionShown(bersalaman, diperiksa, aksiIni?.action)}
                  heldItem={aksiIni?.heldItem}
                  carriedCat={staging.carrier === id ? staging.carriedCat : undefined}
                  reach={i === iPembuka ? doorReach(sejakPintu) : undefined}
                  // the friend takes the hand in step with Mamas, so both hands shake together
                  actionStart={startOf(actionLeader(bersalaman ? urut[iSalam] : id, diperiksa))}
                  handshakeSide={bersalaman ? sisiSalam : undefined}
                  armHoldStart={memegangLengan ? startOf('friend') : undefined}
                  listening={iPembicara >= 0 && i !== iPembicara}
                  langkah={jalanAnak.get(i)?.step ?? undefined}
                />
              </div>
              {id === staging.hugged && iIbu >= 0 ? <HugArms {...titikPelukan(iIbu, i)} layer="front" /> : null}
              {keliling?.depan ? keliling.el : null}
              </React.Fragment>
            );
          })}
          {mochiMendekat ? <ApproachingMochi {...mochiMendekat} height={tinggiDari('mochi')} y={lantai} start={transisi + APPROACH_DELAY_FRAMES} /> : null}
          {efekTampil && data.type !== 'question' ? (
            <ExpressionEffect
              expression={ekspresi(urut[iEfek])}
              x={xs[iEfek] + tinggiDari(urut[iEfek]) * 0.22}
              y={lantai - tinggiDari(urut[iEfek]) * 1.02}
              mulai={transisi + 6}
            />
          ) : null}
          {/* small creatures of the place that fly in front of the characters, so they stay visible */}
          {data.background === 'bee-garden' ? <BeesAboveCharacters /> : null}
        </div>

        {/* lapisan depan: perabot/tanaman kabur yang menyapu cepat saat kamera bergerak */}
        {lensa.depan > 0.05 && !isDoa && !backgroundVideo ? (
          <div style={{ ...stageStyle(clampCamera(kamDepan, fw, fh), fw, fh), opacity: lensa.depan, filter: 'blur(5px)' }}>
            <Foreground id={data.background} />
          </div>
        ) : null}

        {/* dari balik bahu: pendengar tampil besar & kabur di tepi depan */}
        {lensa.bahu !== undefined && lensa.bahu >= 0 ? (
          <BahuDepan id={urut[lensa.bahu]} kiri={xs[lensa.bahu] < (xs[iPembicara] ?? 960)} expression={ekspresi(urut[lensa.bahu])} fw={fw} fh={fh} />
        ) : null}
      </AbsoluteFill>

      {/* lightning briefly lights up the whole frame (soft, never a fast strobe) */}
      {STORM_BACKGROUNDS.includes(data.background) && !isDoa ? (
        <AbsoluteFill
          style={{ backgroundColor: '#DDE5FF', opacity: lightningAt(frame, lightningCues.length ? lightningCues : undefined).strength * LIGHTNING_OVERLAY_OPACITY, pointerEvents: 'none' }}
        />
      ) : null}

      {/* a power cut darkens the room; a flashlight lights a warm pool */}
      {darkness > 0 ? <BlackoutLayer darkness={darkness} pool={lightPool(frame, lightStart)} light={lightScreen} zoom={kam.z} /> : null}

      {/* another place shown for a while (night sky, desert, dawn), without the characters */}
      {cutaways.length && !isDoa ? <CutawayLayer windows={cutaways} /> : null}

      {/* an AI picture alternating with the animated characters, moving and with live weather */}
      {data.illustration?.image && !isDoa ? (
        <IllustrationLayer
          image={data.illustration.image}
          prompt={data.illustration.prompt}
          duration={durasi}
          hasCharacters={urut.length > 0 || Boolean(staging.sitterOnBed)}
          beats={[...timed.filter((a) => a.at && a.startFrame > 0).map((a) => a.startFrame), ...moodBeats.map((b) => b.frame)]}
        />
      ) : null}

      {/* vinyet lembut: mata tertuju ke tengah, menambah kesan kedalaman */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(20,15,40,0.28) 100%)', pointerEvents: 'none' }} />

      {isDoa ? <KartuDoa prayer={data.prayer!} title={data.screenText} /> : null}

      {!isDoa && data.screenText ? (
        <TeksLayar text={data.screenText} gelap={gelap} besar={data.type === 'question' || urut.length === 0} />
      ) : null}

      {data.type === 'question' ? <TitikBerpikir mulai={durasi - fps * 3} gelap={gelap} /> : null}

      {denganSubtitle && !isDoa ? <Subtitle text={data.narration} durasi={durasiIsi} speaker={data.speaker} mulai={transisi} shifts={data.subtitleShifts} alignment={data.speechAlignment} /> : null}
    </AbsoluteFill>
    </CharacterLightContext.Provider>
    </LightningCuesProvider>
  );
};
