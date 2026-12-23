import Link from 'next/link';

/**
 * The search box of a list page: a field with a magnifier, a "Cari" button on the same line and, while searching, a
 * link that clears it. A plain GET form, so it works without JavaScript and the search stays in the address.
 */
export function SearchBox({
  action,
  value,
  placeholder,
  clearHref,
  hidden = {},
}: {
  action: string;
  value: string;
  placeholder: string;
  /** Where "Hapus" leads: the page without the search. */
  clearHref: string;
  /** Other address fields to keep (an open filter, folded columns). */
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} className="kotak-cari" role="search">
      {Object.entries(hidden).map(([name, hiddenValue]) => (hiddenValue ? <input key={name} type="hidden" name={name} value={hiddenValue} /> : null))}
      <span className="kotak-cari-isi">
        <span className="kotak-cari-ikon" aria-hidden="true">
          🔍
        </span>
        <input type="search" name="cari" defaultValue={value} placeholder={placeholder} aria-label={placeholder} />
      </span>
      <button type="submit">Cari</button>
      {value ? (
        <Link href={clearHref} className="kecil">
          Hapus
        </Link>
      ) : null}
    </form>
  );
}
