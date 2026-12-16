import React from 'react';
import { useCurrentFrame } from 'remotion';
import type { CharacterAction, Character, SceneProp as PropertiId } from '@kantor/shared/types';
import { isTableFood, FoodTable, FloorProp } from './ItemArt';
import { PaintedShading } from '../characters/PaintedShading';

// Menata properti adegan di lantai panggung (koordinat 1920x1080): makanan dikumpulkan di satu
// meja kecil, sajadah di bawah tokoh, sisanya mengisi ruang kosong di samping tokoh.

type Letak = { x: number; isi: React.ReactNode; lebar: number };

/** Ruang kosong di lantai yang tidak bertabrakan dengan tokoh. */
function cariTempat(lebar: number, xs: number[], terpakai: Letak[], vertikal: boolean): number | undefined {
  const kandidat = vertikal ? [700, 1220, 960, 600, 1320] : [330, 1590, 960, 620, 1300, 160, 1760];
  return kandidat.find(
    (x) =>
      xs.every((t) => Math.abs(t - x) > lebar / 2 + (vertikal ? 70 : 120)) &&
      terpakai.every((p) => Math.abs(p.x - x) > (p.lebar + lebar) / 2 + 20),
  );
}

export const ScenePropsLayer: React.FC<{
  props: PropertiId[];
  actions: CharacterAction[];
  urut: Character[];
  xs: number[];
  lantai: number;
  /** skala properti agar sebanding dengan tinggi tokoh */
  skala: number;
  vertikal: boolean;
  /** 'bawah' = lapisan lantai di bawah tokoh (sajadah, bantal), 'belakang' = sisanya */
  lapisan: 'bawah' | 'belakang';
}> = ({ props: sceneProps, actions, urut, xs, lantai, skala, vertikal, lapisan }) => {
  const frame = useCurrentFrame();
  const unik = [...new Set(sceneProps)].slice(0, 3);
  const isi: React.ReactNode[] = [];

  if (lapisan === 'bawah') {
    if (unik.includes('prayer-mat')) {
      // di bawah tokoh yang berdoa/membaca, atau di tengah rombongan
      const iTokoh = urut.findIndex((id) => actions.some((a) => a.character === id && (a.action === 'praying' || a.action === 'reading-quran')));
      const x = iTokoh >= 0 ? xs[iTokoh] : xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 960;
      isi.push(
        <g key="prayer-mat" transform={`translate(${x} ${lantai + 24 * skala}) scale(${skala})`}>
          <PaintedShading>
            <FloorProp id="prayer-mat" frame={frame} />
          </PaintedShading>
        </g>,
      );
    }
    // Mochi yang tidur berbaring di bantal
    const iMochi = urut.indexOf('mochi');
    if (iMochi >= 0 && actions.some((a) => a.character === 'mochi' && a.action === 'sleeping')) {
      isi.push(
        <g key="pillow" transform={`translate(${xs[iMochi]} ${lantai + 10}) scale(${skala * 0.9})`}>
          <PaintedShading>
            <FloorProp id="pillow" frame={frame} />
          </PaintedShading>
        </g>,
      );
    }
  } else {
    const terpakai: Letak[] = [];
    const makanan = unik.filter(isTableFood);
    if (makanan.length) {
      const lebar = Math.max(170, makanan.length * 100 + 40) * skala;
      const x = cariTempat(lebar, xs, terpakai, vertikal);
      if (x !== undefined) {
        terpakai.push({
          x,
          lebar,
          isi: (
            <g key="meja" transform={`translate(${x} ${lantai}) scale(${skala})`}>
              <PaintedShading>
                <FoodTable isi={makanan} />
              </PaintedShading>
            </g>
          ),
        });
      }
    }
    for (const p of unik.filter((p) => !isTableFood(p) && p !== 'prayer-mat' && p !== 'pillow')) {
      const lebar = (p === 'potted-tree' ? 200 : p === 'toy-box' ? 150 : p === 'quran-stand' ? 140 : 110) * skala;
      const x = cariTempat(lebar, xs, terpakai, vertikal);
      if (x === undefined) continue;
      terpakai.push({
        x,
        lebar,
        isi: (
          <g key={p} transform={`translate(${x} ${lantai}) scale(${skala})`}>
            <PaintedShading>
              <FloorProp id={p} frame={frame} />
            </PaintedShading>
          </g>
        ),
      });
    }
    isi.push(...terpakai.map((t) => t.isi));
  }

  if (!isi.length) return null;
  return (
    <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
      {isi}
    </svg>
  );
};
