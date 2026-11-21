// Digital products sold alongside the channel (worksheets, prayer posters, flashcards, story books, bundles).
// One product is made per day, reviewed by the owner, then uploaded by hand to lynk.id and Shopee from a
// ready-to-upload package (neither has an upload API we can use). The pure helpers are unit-tested; the
// store keeps one JSON file per product in data/products and its files in data/products/<id>/.
import fs from 'node:fs';
import path from 'node:path';
import { paths, writeJsonAtomic } from './store.ts';
import type { ProductContent } from './productContent.ts';

export * from './productContent.ts';

export const PRODUCT_TYPES = ['worksheet', 'poster', 'flashcards', 'storybook', 'bundle', 'fairytales'] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  worksheet: 'Worksheet',
  poster: 'Poster doa & adab',
  flashcards: 'Flashcard',
  storybook: 'Buku cerita',
  bundle: 'Bundle episode',
  fairytales: 'Buku dongeng full colour',
};

export const PRODUCT_STATUSES = ['making', 'needs_review', 'ready', 'listed', 'rejected', 'failed'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  making: 'Sedang dibuat…',
  needs_review: 'Perlu ditinjau',
  ready: 'Siap diunggah',
  listed: 'Sudah dijual',
  rejected: 'Ditolak',
  failed: 'Gagal dibuat',
};

export const MARKETPLACES = ['lynk', 'shopee'] as const;
export type Marketplace = (typeof MARKETPLACES)[number];

export const MARKETPLACE_LABEL: Record<Marketplace, string> = { lynk: 'lynk.id', shopee: 'Shopee' };

/** Where the owner adds a product by hand on each marketplace. */
export const MARKETPLACE_UPLOAD_URL: Record<Marketplace, string> = {
  lynk: 'https://lynk.id/admin',
  shopee: 'https://seller.shopee.co.id/portal/product/new',
};

export interface ProductListing {
  title: string;
  description: string;
  priceIdr: number;
  tags: string[];
}

export interface Product {
  id: string;
  type: ProductType;
  title: string;
  /** The episode it accompanies, if any. */
  episodeId?: string;
  status: ProductStatus;
  created: string;
  updated: string;
  note?: string;
  content?: ProductContent;
  /** Files in data/products/<id>/: the PDF to sell, the cover, and page previews. */
  files?: { pdf?: string; cover?: string; previews?: string[] };
  listings?: Record<Marketplace, ProductListing>;
  /** Selling points on the cover (kept to redraw it). */
  coverPoints?: string[];
  /** Marked by the owner after uploading by hand. */
  listed?: Partial<Record<Marketplace, { at: string; url?: string }>>;
}

/** Suggested starting price per type (rupiah); the owner may change it before uploading. */
export const DEFAULT_PRICE_IDR: Record<ProductType, number> = {
  worksheet: 15_000,
  poster: 10_000,
  flashcards: 20_000,
  storybook: 25_000,
  bundle: 39_000,
  fairytales: 35_000,
};

/** Price range accepted for a digital product (rupiah). */
export const PRICE_RANGE_IDR = { min: 5_000, max: 500_000 } as const;

/** Title length each marketplace accepts (characters). */
export const LISTING_TITLE_LENGTH: Record<Marketplace, { min: number; max: number }> = {
  lynk: { min: 10, max: 100 },
  shopee: { min: 25, max: 120 },
};
const MIN_DESCRIPTION_CHARS = 100;
const MAX_TAGS = 10;

/** Product types that need an episode (their pictures or story come from it). */
export const EPISODE_PRODUCT_TYPES: readonly ProductType[] = ['storybook', 'bundle'];
/** Product types with their own stories, never tied to an episode. */
export const STANDALONE_PRODUCT_TYPES: readonly ProductType[] = ['fairytales'];

/** The type to make next: the one made least recently, in the listed order on a tie. */
export function nextProductType(recentFirst: readonly ProductType[]): ProductType {
  const lastIndex = (type: ProductType) => {
    const index = recentFirst.indexOf(type);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  return [...PRODUCT_TYPES].sort((a, b) => lastIndex(b) - lastIndex(a))[0];
}

interface EpisodeForProduct {
  id: string;
  /** Published or scheduled with a rendered video. */
  rendered: boolean;
  isStory: boolean;
  /** ISO time it was last changed; newer episodes are preferred. */
  modified: string;
}

/**
 * The episode a product of `type` accompanies: the newest rendered story episode that has no product of that
 * type yet. Undefined when none is left (types that need an episode then wait).
 */
export function episodeForProduct(type: ProductType, episodes: readonly EpisodeForProduct[], products: readonly Pick<Product, 'type' | 'episodeId'>[]): string | undefined {
  if (STANDALONE_PRODUCT_TYPES.includes(type)) return undefined;
  const used = new Set(products.filter((p) => p.type === type && p.episodeId).map((p) => p.episodeId));
  return [...episodes]
    .filter((ep) => ep.rendered && ep.isStory && !used.has(ep.id))
    .sort((a, b) => b.modified.localeCompare(a.modified))[0]?.id;
}

/** What is wrong with a listing for a marketplace (empty when it can be uploaded). */
export function listingProblems(marketplace: Marketplace, listing: ProductListing): string[] {
  const problems: string[] = [];
  const { min, max } = LISTING_TITLE_LENGTH[marketplace];
  const title = listing.title.trim();
  if (title.length < min || title.length > max) problems.push(`Judul ${MARKETPLACE_LABEL[marketplace]} harus ${min}–${max} karakter (sekarang ${title.length})`);
  if (listing.description.trim().length < MIN_DESCRIPTION_CHARS) problems.push(`Deskripsi minimal ${MIN_DESCRIPTION_CHARS} karakter`);
  if (!Number.isInteger(listing.priceIdr) || listing.priceIdr < PRICE_RANGE_IDR.min || listing.priceIdr > PRICE_RANGE_IDR.max) {
    problems.push(`Harga harus Rp${PRICE_RANGE_IDR.min.toLocaleString('id-ID')}–Rp${PRICE_RANGE_IDR.max.toLocaleString('id-ID')}`);
  }
  if (listing.tags.length > MAX_TAGS) problems.push(`Paling banyak ${MAX_TAGS} tag`);
  return problems;
}

/** Rupiah as the marketplaces show it, e.g. "Rp15.000". */
export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

/** A product id from its title and the time, e.g. "worksheet-doa-hujan-mwq1". */
export function productId(type: ProductType, title: string, now: number): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .replace(/-$/, '');
  return `${type}-${slug || 'produk'}-${now.toString(36).slice(-4)}`;
}

interface DailyProductSettings {
  active: boolean;
  /** "HH:MM" local time after which the day's product is made. */
  time: string;
}

/** Whether today's product should be made now (local date and time as "YYYY-MM-DD" and "HH:MM"). */
export function isDailyProductDue(settings: DailyProductSettings, localDate: string, localTime: string, lastMadeDate: string | undefined): boolean {
  return settings.active && localTime >= settings.time && lastMadeDate !== localDate;
}

export const DEFAULT_DAILY_PRODUCT: DailyProductSettings = { active: true, time: '09:00' };

/** How the products page groups products, in this order (rejected ones last, folded away). */
export const PRODUCT_SECTIONS: readonly { title: string; statuses: readonly ProductStatus[] }[] = [
  { title: 'Perlu ditinjau', statuses: ['needs_review'] },
  { title: 'Siap diunggah', statuses: ['ready'] },
  { title: 'Sedang dibuat', statuses: ['making', 'failed'] },
  { title: 'Sudah dijual', statuses: ['listed'] },
  { title: 'Ditolak', statuses: ['rejected'] },
];

/** Products waiting for the owner: to review, or ready to upload by hand. */
export function productsWaitingForOwner(products: readonly Pick<Product, 'status'>[]): number {
  return products.filter((p) => p.status === 'needs_review' || p.status === 'ready').length;
}

/** After the owner marks one marketplace uploaded: listed once every marketplace has it. */
export function statusAfterListing(listed: Product['listed']): ProductStatus {
  return MARKETPLACES.every((market) => listed?.[market]) ? 'listed' : 'ready';
}

/** The volume number of the next fairy tale book: one past the highest made so far (rejected ones included, so numbers never repeat). */
export function nextFairyTaleVolume(products: readonly Pick<Product, 'content'>[]): number {
  const volumes = products.map((p) => (p.content?.kind === 'fairytales' ? p.content.volume : 0));
  return Math.max(0, ...volumes) + 1;
}

// ---------------------------------------------------------------- store

const productsDir = () => {
  const d = path.join(paths.data(), 'products');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

/** Folder with a product's files (PDF, cover, previews). */
export function productFilesDir(id: string): string {
  const d = path.join(productsDir(), path.basename(id));
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function listProducts(): Product[] {
  return fs
    .readdirSync(productsDir())
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(productsDir(), f), 'utf8')) as Product)
    .sort((a, b) => b.created.localeCompare(a.created));
}

export function getProduct(id: string): Product | undefined {
  const file = path.join(productsDir(), `${path.basename(id)}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Product) : undefined;
}

export function saveProduct(product: Product): Product {
  writeJsonAtomic(path.join(productsDir(), `${path.basename(product.id)}.json`), product);
  return product;
}

/** Change a product, keeping the rest. */
export function updateProduct(id: string, change: Partial<Omit<Product, 'id'>>): Product | undefined {
  const current = getProduct(id);
  if (!current) return undefined;
  return saveProduct({ ...current, ...change, updated: new Date().toISOString() });
}
