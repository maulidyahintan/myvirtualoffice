import { QARIS, QARI_IDS, type QariId } from '@kantor/shared';

/** Choice of the qari who reads the verses, slowest first; sent with the form as `qari`. */
export function QariSelect({ selected }: { selected: QariId }) {
  return (
    <label className="kecil">
      Qari
      <select name="qari" defaultValue={selected}>
        {QARI_IDS.map((id) => (
          <option key={id} value={id}>
            {QARIS[id].name} · {QARIS[id].note}
          </option>
        ))}
      </select>
    </label>
  );
}
