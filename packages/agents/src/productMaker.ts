// Makes one digital product: picks the type and the episode it accompanies, lets the product maker agent
// write its content and marketplace listings, draws every page with the video package's stills (bundled once),
// joins them into an A4 PDF, renders the square cover and saves it for the owner to review.
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { PDFDocument } from 'pdf-lib';
import {
  DEFAULT_DAILY_PRODUCT,
  DEFAULT_PRICE_IDR,
  EPISODE_PRODUCT_TYPES,
  MARKETPLACES,
  PRODUCT_TYPE_LABEL,
  episodeForProduct,
  faceStyleOf,
  getEpisode,
  getProduct,
  isDailyProductDue,
  isoToLocal,
  listEpisodes,
  listProducts,
  listingProblems,
  loadConfig,
  nextFairyTaleVolume,
  nextProductType,
  isFairyPage,
  FAIRY_TALE_SERIES,
  paths,
  productFilesDir,
  productId,
  saveProduct,
  updateProduct,
  writeJsonAtomic,
  type Episode,
  type Product,
  type ProductPageSpec,
  type ProductType,
} from '@kantor/shared';
import { ffmpeg } from './render.ts';
import { runAgent } from './run-agent.ts';
import { A4_POINTS, ILLUSTRATION_FRAME } from './productConstants.ts';
import { ProductDraftSchema, contentFromDraft, fairyIllustrations, pageSpecs, sceneFrameSeconds, storyScenes } from './productPlan.ts';

const PAGE_JPEG_QUALITY = 90;
const PREVIEW_SCALE = 0.25;
const PREVIEW_PAGES = 3;
const MAX_AGENT_TURNS = 6;
const EXCERPT_CHARS = 600;

const isStoryEpisode = (ep: Episode) => (ep.idea.type ?? 'story') === 'story' && Boolean(ep.scenes?.length);
const isRendered = (ep: Episode) => Boolean(ep.render?.video && ep.render.scenes?.length);

/** The type and episode for the next product, unless the owner chose them. */
function chooseTypeAndEpisode(chosenType?: ProductType, chosenEpisode?: string): { type: ProductType; episodeId?: string } {
  const products = listProducts();
  const type = chosenType ?? nextProductType(products.map((p) => p.type));
  if (chosenEpisode) return { type, episodeId: chosenEpisode };
  const episodes = listEpisodes().map((ep) => ({ id: ep.id, rendered: isRendered(ep), isStory: isStoryEpisode(ep), modified: ep.modified }));
  const episodeId = episodeForProduct(type, episodes, products);
  if (!episodeId && EPISODE_PRODUCT_TYPES.includes(type)) throw new Error(`Belum ada episode cerita yang sudah dirender untuk ${PRODUCT_TYPE_LABEL[type]} baru`);
  return { type, episodeId };
}

/** What the agent should know about the accompanied episode: its story, scene by scene, and its prayers. */
function episodeBrief(ep: Episode): string {
  const scenes = (ep.scenes ?? []).map((scene, i) => {
    const prayer = scene.prayer ? ` [doa: ${scene.prayer.arabic} | ${scene.prayer.latin} | ${scene.prayer.meaning}]` : '';
    return `${i + 1}. (${scene.speaker}) ${scene.narration}${prayer}`;
  });
  return [`Episode yang ditemani: "${ep.script?.title ?? ep.idea.title}"`, `Pesan moral: ${ep.idea.moralMessage}`, 'Adegan:', ...scenes].join('\n');
}

/** Themes and tale titles of the fairy tale books made so far, so a new volume tells new stories. */
function earlierFairyTales(products: Product[]): string {
  const books = products.flatMap((p) => (p.content?.kind === 'fairytales' ? [p.content] : []));
  if (!books.length) return 'Ini jilid pertama seri ini.';
  return ['Jilid sebelumnya (jangan diulang):', ...books.map((b) => `- Jilid ${b.volume} "${b.theme}": ${b.stories.map((s) => s.title).join(', ')}`)].join('\n');
}

function agentPrompt(type: ProductType, ep: Episode | undefined, volume: number): string {
  const parts = type === 'bundle' ? 'worksheet, poster, dan flashcards' : type;
  const subject =
    type === 'fairytales'
      ? [`Ini ${FAIRY_TALE_SERIES} jilid ${volume}.`, earlierFairyTales(listProducts())].join('\n')
      : ep
        ? episodeBrief(ep)
        : 'Produk ini berdiri sendiri: pilih tema doa/adab harian yang dekat dengan anak dan belum terlalu umum.';
  return [
    `Buat satu produk jenis "${type}" (${PRODUCT_TYPE_LABEL[type]}). Isi bagian ${parts} pada jawabanmu, plus title, coverPoints, dan listings (lynk & shopee).`,
    `Harga saran: ${DEFAULT_PRICE_IDR[type]} rupiah.`,
    subject,
  ].join('\n\n');
}

let serveUrl: Promise<string> | undefined;
/** The video package bundled once per process, for every page still. */
const videoBundle = () =>
  (serveUrl ??= bundle({ entryPoint: path.join(paths.videoPkg(), 'src', 'index.ts'), publicDir: path.join(paths.videoPkg(), 'public') }));

async function renderStillTo(id: string, inputProps: Record<string, unknown>, output: string, scale = 1, frame = 0) {
  const url = await videoBundle();
  const composition = await selectComposition({ serveUrl: url, id, inputProps });
  await renderStill({ composition, serveUrl: url, output, inputProps, imageFormat: 'jpeg', jpegQuality: PAGE_JPEG_QUALITY, scale, frame, overwrite: true });
}

/** Draw every fairy tale illustration with the scene engine (key → data URL). */
async function drawIllustrations(productId: string, scenes: ReturnType<typeof fairyIllustrations>, dir: string): Promise<Record<string, string>> {
  const cfg = loadConfig();
  const looks = { characterLooks: cfg.characterLooks, faceStyle: faceStyleOf(cfg) };
  const images: Record<string, string> = {};
  const keys = Object.keys(scenes);
  for (const [i, key] of keys.entries()) {
    const file = path.join(dir, `ilustrasi-${key}.jpg`);
    await renderStillTo('SceneIllustration', { scene: scenes[key], ...looks }, file, 1, ILLUSTRATION_FRAME);
    images[key] = asDataUrl(file);
    fs.rmSync(file, { force: true });
    updateProduct(productId, { note: `Menggambar ilustrasi ${i + 1} dari ${keys.length}…` });
  }
  return images;
}

/** The still that draws a page: landscape fairy tale pages, or portrait A4 for the rest. */
const pageComposition = (spec: ProductPageSpec) => (isFairyPage(spec) ? 'StoryBookPage' : 'ProductPage');

const asDataUrl = (file: string) => `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`;

/** Pictures of the chosen scenes, taken from the episode's rendered video (1-based scene → data URL). */
async function scenePictures(ep: Episode, scenes: number[], dir: string): Promise<Record<number, string>> {
  const video = ep.render?.video ? path.join(paths.renders(), ep.render.video) : undefined;
  if (!video || !fs.existsSync(video)) return {};
  const pictures: Record<number, string> = {};
  for (const scene of scenes) {
    const timing = ep.render?.scenes?.[scene - 1];
    if (!timing) continue;
    const file = path.join(dir, `adegan-${scene}.jpg`);
    await ffmpeg(['-y', '-ss', sceneFrameSeconds(timing).toFixed(2), '-i', video, '-frames:v', '1', '-q:v', '3', file]);
    if (fs.existsSync(file)) pictures[scene] = asDataUrl(file);
  }
  return pictures;
}

/** Join the page images into one A4 PDF. */
async function joinIntoPdf(pages: string[], output: string) {
  const pdf = await PDFDocument.create();
  for (const page of pages) {
    const image = await pdf.embedJpg(fs.readFileSync(page));
    // fairy tale pages are landscape: the PDF page follows the picture
    const landscape = image.width > image.height;
    const width = landscape ? A4_POINTS.height : A4_POINTS.width;
    const height = landscape ? A4_POINTS.width : A4_POINTS.height;
    pdf.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
  }
  fs.writeFileSync(output, await pdf.save());
}

/** Draw every page, the previews and the cover; returns the files relative to the product folder. */
async function drawProduct(product: Product, specs: ProductPageSpec[], coverPoints: string[], dir: string): Promise<NonNullable<Product['files']>> {
  const cfg = loadConfig();
  const looks = { characterLooks: cfg.characterLooks, faceStyle: faceStyleOf(cfg) };
  const pages: string[] = [];
  for (const [i, spec] of specs.entries()) {
    const file = path.join(dir, `halaman-${String(i + 1).padStart(2, '0')}.jpg`);
    await renderStillTo(pageComposition(spec), { spec, productTitle: product.title, channelName: cfg.channelName, ...looks }, file);
    pages.push(file);
    updateProduct(product.id, { note: `Menggambar halaman ${i + 1} dari ${specs.length}…` });
  }
  const previews: string[] = [];
  for (const [i, spec] of specs.slice(0, PREVIEW_PAGES).entries()) {
    const file = `pratinjau-${i + 1}.jpg`;
    await renderStillTo(pageComposition(spec), { spec, productTitle: product.title, channelName: cfg.channelName, ...looks }, path.join(dir, file), PREVIEW_SCALE);
    previews.push(file);
  }
  const pdf = `${product.id}.pdf`;
  await joinIntoPdf(pages, path.join(dir, pdf));
  const cover = 'sampul.jpg';
  const preview = previews[0] ? asDataUrl(path.join(dir, previews[0])) : undefined;
  await renderStillTo('ProductCover', { title: product.title, typeLabel: PRODUCT_TYPE_LABEL[product.type], preview, points: coverPoints, ...looks }, path.join(dir, cover));
  // the full-size pages are inside the PDF now
  for (const page of pages) fs.rmSync(page, { force: true });
  return { pdf, cover, previews };
}

/** Make one product (type and episode chosen automatically unless given) and leave it for the owner to review. */
export async function makeProduct(options: { type?: ProductType; episodeId?: string } = {}): Promise<Product> {
  const { type, episodeId } = chooseTypeAndEpisode(options.type, options.episodeId);
  const ep = episodeId ? getEpisode(episodeId) : undefined;
  const now = new Date();
  const title = ep ? (ep.script?.title ?? ep.idea.title) : PRODUCT_TYPE_LABEL[type];
  const product = saveProduct({
    id: productId(type, title, now.getTime()),
    type,
    title,
    episodeId,
    status: 'making',
    created: now.toISOString(),
    updated: now.toISOString(),
    note: 'Pembuat produk sedang menulis isinya…',
  });
  try {
    const volume = nextFairyTaleVolume(listProducts());
    const draft = await runAgent({ peran: 'pembuat-produk', schema: ProductDraftSchema, prompt: agentPrompt(type, ep, volume), maxTurns: MAX_AGENT_TURNS });
    const content = contentFromDraft(type, draft, volume);
    updateProduct(product.id, { title: draft.title, content, listings: draft.listings, coverPoints: draft.coverPoints, note: 'Menggambar halaman…' });
    const dir = productFilesDir(product.id);
    const pictures = ep ? await scenePictures(ep, storyScenes(content), dir) : {};
    const illustrations = await drawIllustrations(product.id, fairyIllustrations(content), dir);
    const files = await drawProduct({ ...product, title: draft.title }, pageSpecs(content, draft.title, pictures, illustrations), draft.coverPoints, dir);
    const problems = MARKETPLACES.flatMap((market) => listingProblems(market, draft.listings[market]));
    const note = problems.length ? `Periksa listing sebelum diunggah: ${problems.join('; ')}` : 'Siap ditinjau: periksa isi dan dalilnya, lalu setujui.';
    return updateProduct(product.id, { status: 'needs_review', files, note })!;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    updateProduct(product.id, { status: 'failed', note: reason.slice(0, EXCERPT_CHARS) });
    throw error;
  }
}

/**
 * Draw a product's pages again from its saved content and listings (no agent): after the page drawings were
 * improved, or when its files are missing. The product goes back to review.
 */
export async function redrawProduct(id: string): Promise<Product> {
  const product = getProduct(id);
  if (!product?.content) throw new Error(`Produk ${id} tidak ada atau belum punya isi`);
  updateProduct(id, { status: 'making', note: 'Menggambar ulang halaman…' });
  try {
    const dir = productFilesDir(id);
    const ep = product.episodeId ? getEpisode(product.episodeId) : undefined;
    const pictures = ep ? await scenePictures(ep, storyScenes(product.content), dir) : {};
    const illustrations = await drawIllustrations(id, fairyIllustrations(product.content), dir);
    const coverPoints = product.coverPoints ?? [PRODUCT_TYPE_LABEL[product.type]];
    const files = await drawProduct(product, pageSpecs(product.content, product.title, pictures, illustrations), coverPoints, dir);
    return updateProduct(id, { status: 'needs_review', files, note: 'Digambar ulang: periksa lagi lalu setujui.' })!;
  } catch (error) {
    updateProduct(id, { status: 'failed', note: (error instanceof Error ? error.message : String(error)).slice(0, EXCERPT_CHARS) });
    throw error;
  }
}

// ---------------------------------------------------------------- daily product

interface DailyProductState {
  date: string;
  result: 'running' | 'ok' | 'failed';
  productId?: string;
  message?: string;
}

const dailyStateFile = () => path.join(paths.data(), 'produk-harian.json');

function readDailyState(): DailyProductState | undefined {
  try {
    return JSON.parse(fs.readFileSync(dailyStateFile(), 'utf8')) as DailyProductState;
  } catch {
    return undefined; // never ran yet
  }
}

/** Make today's product once, after the configured time (called by the daily scheduler). */
export async function runDailyProductIfDue() {
  const cfg = loadConfig();
  const settings = cfg.dailyProduct ?? DEFAULT_DAILY_PRODUCT;
  const [date, time] = isoToLocal(new Date().toISOString(), cfg.timeZone).split('T');
  const state = readDailyState();
  // one attempt per day: a failure is told on the products page and tried again tomorrow
  if (!isDailyProductDue(settings, date, time, state?.date)) return console.log('Produk harian: belum waktunya atau sudah dibuat hari ini');
  writeJsonAtomic(dailyStateFile(), { date, result: 'running' } satisfies DailyProductState);
  try {
    const product = await makeProduct();
    writeJsonAtomic(dailyStateFile(), { date, result: 'ok', productId: product.id } satisfies DailyProductState);
    console.log(`✅ Produk harian: ${product.title}`);
  } catch (error) {
    writeJsonAtomic(dailyStateFile(), { date, result: 'failed', message: error instanceof Error ? error.message : String(error) } satisfies DailyProductState);
    throw error;
  }
}
