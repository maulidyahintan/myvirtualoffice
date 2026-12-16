import Link from 'next/link';
import {
  DEFAULT_DAILY_PRODUCT,
  MARKETPLACES,
  MARKETPLACE_LABEL,
  MARKETPLACE_UPLOAD_URL,
  PRODUCT_SECTIONS,
  PRODUCT_STATUS_LABEL,
  PRODUCT_TYPES,
  PRODUCT_TYPE_LABEL,
  formatRupiah,
  getEpisode,
  isBusy,
  listEpisodes,
  listProducts,
  listingProblems,
  loadConfig,
  type Marketplace,
  type Product,
} from '@kantor/shared';
import { approveProduct, makeProductNow, markProductListed, redrawProductNow, rejectProduct, saveDailyProduct } from '../actions';
import { AutoRefresh } from '@/components/AutoRefresh';
import { CopyButton } from '@/components/CopyButton';
import { SubmitButton } from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';

const fileUrl = (product: Product, file: string, download = false) => `/api/products/${product.id}/${file}?v=${product.updated}${download ? '&unduh' : ''}`;

function episodeTitle(id: string | undefined): string | undefined {
  if (!id) return undefined;
  try {
    const ep = getEpisode(id);
    return ep.script?.title ?? ep.idea.title;
  } catch {
    return undefined; // the episode was deleted meanwhile
  }
}

const IdField = ({ id }: { id: string }) => <input type="hidden" name="id" value={id} />;

/** One marketplace's ready-to-paste listing, with copy buttons, the upload link and the "uploaded" mark. */
function ListingPanel({ product, market }: { product: Product; market: Marketplace }) {
  const listing = product.listings?.[market];
  if (!listing) return null;
  const problems = listingProblems(market, listing);
  const listed = product.listed?.[market];
  return (
    <div className="panel stack" style={{ gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <b>{MARKETPLACE_LABEL[market]}</b>
        {listed ? (
          <span className="badge selesai">✓ diunggah</span>
        ) : (
          <a className="tombol sekunder kecil" href={MARKETPLACE_UPLOAD_URL[market]} target="_blank" rel="noreferrer">
            Buka {MARKETPLACE_LABEL[market]} ↗
          </a>
        )}
      </div>
      {problems.length ? <p className="kecil peringatan" style={{ margin: 0 }}>⚠️ {problems.join('; ')}</p> : null}
      <div className="row kecil" style={{ gap: 8, alignItems: 'baseline' }}>
        <span style={{ flex: 1 }}>
          <b>Judul:</b> {listing.title}
        </span>
        <CopyButton text={listing.title} />
      </div>
      <div className="row kecil" style={{ gap: 8, alignItems: 'baseline' }}>
        <span style={{ flex: 1 }}>
          <b>Harga:</b> {formatRupiah(listing.priceIdr)}
        </span>
        <CopyButton text={String(listing.priceIdr)} label="Salin angka" />
      </div>
      <details className="kecil">
        <summary>Deskripsi</summary>
        <p style={{ whiteSpace: 'pre-wrap' }}>{listing.description}</p>
        <CopyButton text={listing.description} label="Salin deskripsi" />
      </details>
      <div className="row kecil" style={{ gap: 8, alignItems: 'baseline' }}>
        <span style={{ flex: 1 }}>
          <b>Tag:</b> {listing.tags.join(', ')}
        </span>
        <CopyButton text={listing.tags.join(', ')} />
      </div>
      {listed?.url ? (
        <a className="kecil" href={listed.url} target="_blank" rel="noreferrer">
          Lihat di {MARKETPLACE_LABEL[market]} ↗
        </a>
      ) : null}
      {product.status === 'ready' && !listed ? (
        <form action={markProductListed} className="row" style={{ gap: 6 }}>
          <IdField id={product.id} />
          <input type="hidden" name="pasar" value={market} />
          <input type="url" name="url" placeholder={`Tautan produk di ${MARKETPLACE_LABEL[market]} (opsional)`} style={{ flex: 1, minWidth: 180 }} />
          <SubmitButton className="sekunder" teksProses="Menyimpan…">
            ✓ Sudah diunggah
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const episode = episodeTitle(product.episodeId);
  const files = product.files;
  return (
    <div className="panel stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
        {files?.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- local file served by our own route
          <img src={fileUrl(product, files.cover)} alt={`Sampul ${product.title}`} style={{ width: 160, borderRadius: 10 }} />
        ) : null}
        <div className="stack" style={{ gap: 6, flex: 1, minWidth: 220 }}>
          <div className="row" style={{ gap: 8, justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>{product.title}</h2>
            <span className="badge">{PRODUCT_STATUS_LABEL[product.status]}</span>
          </div>
          <div className="kecil muted">
            {PRODUCT_TYPE_LABEL[product.type]}
            {episode ? (
              <>
                {' '}
                · menemani <Link href={`/episode/${product.episodeId}`}>{episode}</Link>
              </>
            ) : null}
          </div>
          {product.note ? (
            <p className={`kecil ${product.status === 'failed' ? 'peringatan' : 'muted'}`} style={{ margin: 0 }}>
              {product.note}
            </p>
          ) : null}
          {files?.pdf ? (
            <div className="row" style={{ gap: 8 }}>
              <a className="tombol sekunder kecil" href={fileUrl(product, files.pdf)} target="_blank" rel="noreferrer">
                📄 Lihat PDF
              </a>
              <a className="tombol sekunder kecil" href={fileUrl(product, files.pdf, true)}>
                ⬇️ Unduh PDF
              </a>
              {files.cover ? (
                <a className="tombol sekunder kecil" href={fileUrl(product, files.cover, true)}>
                  ⬇️ Unduh sampul
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {files?.previews?.length ? (
        <div className="row" style={{ gap: 8 }}>
          {files.previews.map((preview) => (
            // eslint-disable-next-line @next/next/no-img-element -- local file served by our own route
            <img key={preview} src={fileUrl(product, preview)} alt="Pratinjau halaman" style={{ width: 120, borderRadius: 6, border: '1px solid #e5dccb' }} />
          ))}
        </div>
      ) : null}
      {product.status === 'needs_review' ? (
        <div className="row" style={{ gap: 8 }}>
          <form action={approveProduct}>
            <IdField id={product.id} />
            <SubmitButton teksProses="Menyimpan…">✅ Isi & dalil sudah benar, setujui</SubmitButton>
          </form>
          <form action={rejectProduct}>
            <IdField id={product.id} />
            <SubmitButton className="sekunder" teksProses="…">
              ❌ Tolak
            </SubmitButton>
          </form>
          <form action={redrawProductNow}>
            <IdField id={product.id} />
            <SubmitButton className="sekunder" teksProses="Memulai…" title="Gambar halaman lagi dari isi yang sama, tanpa menulis ulang">
              🎨 Gambar ulang
            </SubmitButton>
          </form>
        </div>
      ) : null}
      {product.status === 'ready' || product.status === 'listed' ? (
        <div className="stack" style={{ gap: 8 }}>
          {MARKETPLACES.map((market) => (
            <ListingPanel key={market} product={product} market={market} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function ProductsPage() {
  const products = listProducts();
  const making = isBusy('produk') || products.some((p) => p.status === 'making');
  const cfg = loadConfig();
  const daily = cfg.dailyProduct ?? DEFAULT_DAILY_PRODUCT;
  const episodes = listEpisodes().filter((ep) => ep.render?.video && (ep.idea.type ?? 'story') === 'story');
  return (
    <div className="stack">
      <AutoRefresh aktif={making} detik={8} />
      <h1 style={{ margin: 0 }}>🛍️ Produk Digital</h1>
      <p className="muted" style={{ margin: 0 }}>
        Worksheet, poster doa & adab, flashcard, buku cerita, dan bundle episode, siap cetak A4. Setiap produk diperiksa dulu, lalu diunggah manual ke
        lynk.id dan Shopee memakai teks dan file yang sudah disiapkan.
      </p>

      <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        <form action={makeProductNow} className="panel stack" style={{ gap: 8, flex: 2, minWidth: 280 }}>
          <b>Buat produk sekarang</b>
          <label className="kecil">
            Jenis
            <select name="jenis" defaultValue="">
              <option value="">Otomatis (bergiliran)</option>
              {PRODUCT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PRODUCT_TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </label>
          <label className="kecil">
            Menemani episode
            <select name="episode" defaultValue="">
              <option value="">Otomatis (episode terbaru yang belum punya)</option>
              {episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.script?.title ?? ep.idea.title}
                </option>
              ))}
            </select>
          </label>
          <div>
            <SubmitButton type="submit" disabled={making} teksProses="Memulai…">
              {making ? 'Produk sedang dibuat…' : '🛠️ Buat produk'}
            </SubmitButton>
          </div>
        </form>
        <form action={saveDailyProduct} className="panel stack" style={{ gap: 8, flex: 1, minWidth: 220 }}>
          <b>Produk harian</b>
          <label className="row kecil" style={{ gap: 6 }}>
            <input type="checkbox" name="aktif" defaultChecked={daily.active} /> Buat 1 produk setiap hari
          </label>
          <label className="kecil">
            Mulai jam
            <input type="time" name="jam" defaultValue={daily.time} />
          </label>
          <div>
            <SubmitButton className="sekunder" type="submit" teksProses="Menyimpan…">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </div>

      {PRODUCT_SECTIONS.map((section) => {
        const shown = products.filter((p) => section.statuses.includes(p.status));
        if (!shown.length) return null;
        const cards = shown.map((product) => <ProductCard key={product.id} product={product} />);
        return section.statuses.includes('rejected') ? (
          <details key={section.title}>
            <summary>
              {section.title} ({shown.length})
            </summary>
            <div className="stack">{cards}</div>
          </details>
        ) : (
          <section key={section.title} className="stack">
            <h2 style={{ margin: '8px 0 0' }}>
              {section.title} ({shown.length})
            </h2>
            {cards}
          </section>
        );
      })}
      {products.length ? null : <p className="muted">Belum ada produk. Klik &quot;Buat produk&quot; atau tunggu produk harian.</p>}
    </div>
  );
}
