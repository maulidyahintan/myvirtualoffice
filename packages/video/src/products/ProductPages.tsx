// Printable product pages (A4 portrait at 300 dpi) and the square marketplace cover. Every page carries the
// channel's look: the logo, the faceless characters and a footer saying it is for personal use.
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import type { FlashcardsContent, PosterContent, ProductPageSpec, WorksheetPage } from '@kantor/shared/productContent';
import type { CharacterLooks, FaceStyle } from '@kantor/shared/types';
import { Logo } from '../brand/Logo';
import { CharacterFigure } from '../characters/CharacterFigure';
import { arabicFont, textFont, titleFont, warna } from '../theme';
import { ColoringArt } from './ColoringArt';
import { A4, FOOTER_PX, HEADER_PX, PAGE_MARGIN_PX, TRACES_PER_ROW, cardBoxes, contentBox, coverTitleSize, matchingOrder, tracingFontSize, tracingRows } from './pageLayout';

const INK = warna.teksGelap;
const SOFT = '#7A7383';
const ACCENT = '#2F6F5E';
const PAPER = '#FFFDF7';
const TRACE = '#B9B4C2';


export type ProductPageProps = {
  spec: ProductPageSpec;
  productTitle: string;
  channelName: string;
  characterLooks?: CharacterLooks;
  faceStyle?: FaceStyle;
};

const Footer: React.FC<{ channelName: string }> = ({ channelName }) => (
  <div
    style={{
      position: 'absolute',
      left: PAGE_MARGIN_PX,
      right: PAGE_MARGIN_PX,
      bottom: PAGE_MARGIN_PX,
      height: FOOTER_PX - 40,
      borderTop: `4px solid ${warna.emas}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontFamily: textFont,
      fontSize: 46,
      color: SOFT,
    }}
  >
    <Logo tinggi={110} />
    <span>© {channelName} · untuk pemakaian pribadi, tidak untuk dijual ulang</span>
  </div>
);

const Header: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div style={{ position: 'absolute', left: PAGE_MARGIN_PX, right: PAGE_MARGIN_PX, top: PAGE_MARGIN_PX, height: HEADER_PX - 60 }}>
    <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 130, color: ACCENT, lineHeight: 1.1 }}>{title}</div>
    {subtitle ? <div style={{ fontFamily: textFont, fontSize: 60, color: SOFT, marginTop: 20 }}>{subtitle}</div> : null}
    <div style={{ fontFamily: textFont, fontSize: 52, color: INK, marginTop: 24 }}>Nama: ______________________ Tanggal: ____________</div>
  </div>
);

/** Arabic letters are traced right to left; Latin ones left to right. */
const isArabic = (text: string) => /[؀-ۿ]/.test(text);

const TracingPage: React.FC<{ page: Extract<WorksheetPage, { type: 'tracing' }> }> = ({ page }) => (
  <>
    {tracingRows(page.letters.length).map((row, i) => {
      const letter = page.letters[i];
      const arabic = isArabic(letter);
      const cell = row.width / (TRACES_PER_ROW + 1);
      const font = arabic ? arabicFont : titleFont;
      return (
        <div key={i} style={{ position: 'absolute', left: row.x, top: row.y, width: row.width, height: row.height, display: 'flex', flexDirection: arabic ? 'row-reverse' : 'row', borderBottom: `3px dashed ${TRACE}` }}>
          {Array.from({ length: TRACES_PER_ROW + 1 }, (_, k) => (
            <svg key={k} width={cell} height={row.height} viewBox={`0 0 ${cell} ${row.height}`}>
              <text
                x={cell / 2}
                y={row.height * 0.72}
                textAnchor="middle"
                fontFamily={font}
                fontSize={tracingFontSize(letter, cell, row.height)}
                fontWeight={700}
                fill={k === 0 ? INK : 'none'}
                stroke={k === 0 ? 'none' : TRACE}
                strokeWidth={6}
                strokeDasharray={k === 0 ? undefined : '14 12'}
              >
                {letter}
              </text>
            </svg>
          ))}
        </div>
      );
    })}
  </>
);

const MatchingPage: React.FC<{ page: Extract<WorksheetPage, { type: 'matching' }> }> = ({ page }) => {
  const area = contentBox();
  const order = matchingOrder(page.pairs.length, page.title.length + page.pairs.length);
  const rowHeight = area.height / Math.max(page.pairs.length, 1);
  const item = (text: string): React.CSSProperties => ({
    fontFamily: isArabic(text) ? arabicFont : textFont,
    fontSize: isArabic(text) ? 110 : 72,
    fontWeight: 700,
    color: INK,
    width: area.width * 0.38,
  });
  return (
    <>
      {page.pairs.map((pair, i) => (
        <div key={i} style={{ position: 'absolute', left: area.x, top: area.y + i * rowHeight, width: area.width, height: rowHeight, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={item(pair.left)}>{pair.left}</div>
          <div style={{ width: 40, height: 40, borderRadius: 20, background: INK }} />
          <div style={{ flex: 1 }} />
          <div style={{ width: 40, height: 40, borderRadius: 20, background: INK }} />
          <div style={{ ...item(page.pairs[order[i]].right), textAlign: 'right' }}>{page.pairs[order[i]].right}</div>
        </div>
      ))}
    </>
  );
};

const ColoringPage: React.FC<{ page: Extract<WorksheetPage, { type: 'coloring' }> }> = ({ page }) => {
  const area = contentBox();
  const size = Math.min(area.width, area.height - 260);
  return (
    <div style={{ position: 'absolute', left: area.x, top: area.y, width: area.width, height: area.height, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <ColoringArt item={page.item} size={size} />
      <div style={{ fontFamily: textFont, fontSize: 70, color: INK, marginTop: 40, textAlign: 'center' }}>{page.caption}</div>
    </div>
  );
};

const QuizPage: React.FC<{ page: Extract<WorksheetPage, { type: 'quiz' }> }> = ({ page }) => {
  const area = contentBox();
  const rowHeight = area.height / Math.max(page.questions.length, 1);
  return (
    <>
      {page.questions.map((q, i) => (
        <div key={i} style={{ position: 'absolute', left: area.x, top: area.y + i * rowHeight, width: area.width, fontFamily: textFont, color: INK }}>
          <div style={{ fontSize: 68, fontWeight: 700 }}>
            {i + 1}. {q.question}
          </div>
          <div style={{ display: 'flex', gap: 60, marginTop: 30, fontSize: 60 }}>
            {q.options.map((option, k) => (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ width: 60, height: 60, borderRadius: 30, border: `6px solid ${INK}` }} />
                {option}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
};

const PosterPage: React.FC<{ poster: PosterContent }> = ({ poster }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, #FFF6E4 0%, #FFE9F0 100%)', alignItems: 'center', padding: PAGE_MARGIN_PX, paddingTop: PAGE_MARGIN_PX + 40 }}>
    <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 170, color: ACCENT, textAlign: 'center', lineHeight: 1.1 }}>{poster.heading}</div>
    <div style={{ background: warna.kartu, border: `14px solid ${warna.emas}`, borderRadius: 80, padding: '90px 110px', marginTop: 90, width: '100%', textAlign: 'center' }}>
      {poster.arabic ? (
        <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 190, lineHeight: 1.7, color: INK, fontWeight: 700 }}>
          {poster.arabic}
        </div>
      ) : null}
      {poster.latin ? <div style={{ fontFamily: textFont, fontStyle: 'italic', fontSize: 82, color: SOFT, marginTop: 30 }}>{poster.latin}</div> : null}
      <div style={{ fontFamily: textFont, fontWeight: 700, fontSize: 90, color: ACCENT, marginTop: 40 }}>“{poster.meaning}”</div>
      <div style={{ fontFamily: textFont, fontSize: 56, color: SOFT, marginTop: 30 }}>{poster.source}</div>
    </div>
    {poster.points.length ? (
      <div style={{ marginTop: 70, width: '100%', fontFamily: textFont, fontSize: 76, color: INK }}>
        {poster.points.map((point, i) => (
          <div key={i} style={{ display: 'flex', gap: 30, marginBottom: 30 }}>
            <span style={{ color: warna.emas }}>★</span>
            <span>{point}</span>
          </div>
        ))}
      </div>
    ) : null}
    <div style={{ position: 'absolute', bottom: PAGE_MARGIN_PX + FOOTER_PX, right: PAGE_MARGIN_PX, display: 'flex', alignItems: 'flex-end' }}>
      <CharacterFigure id="mother" expression="happy" bicara={false} tinggi={760} lihatX={1} diam />
      <CharacterFigure id="mamas" expression="happy" bicara={false} tinggi={540} lambai diam />
    </div>
  </AbsoluteFill>
);

const FlashcardsPage: React.FC<{ cards: FlashcardsContent['cards'] }> = ({ cards }) => (
  <>
    {cardBoxes(cards.length).map((box, i) => {
      const card = cards[i];
      const half = box.width / 2;
      return (
        <div key={i} style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height, border: `6px solid ${INK}`, borderRadius: 40, display: 'flex', background: '#FFFFFF' }}>
          <div style={{ width: half, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 30, textAlign: 'center' }}>
            {card.arabic ? (
              <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 150, fontWeight: 700, color: INK, lineHeight: 1.5 }}>
                {card.arabic}
              </div>
            ) : null}
            <div style={{ fontFamily: titleFont, fontSize: card.arabic ? 60 : 96, fontWeight: 700, color: ACCENT }}>{card.front}</div>
          </div>
          {/* fold line: cut the card out, fold it here and glue the halves back to back */}
          <div style={{ width: 0, borderLeft: `5px dashed ${TRACE}` }} />
          <div style={{ width: half, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center', fontFamily: textFont, fontSize: 58, color: INK }}>
            {card.back}
          </div>
        </div>
      );
    })}
  </>
);

const StoryPage: React.FC<{ image?: string; text: string; pageNumber: number }> = ({ image, text, pageNumber }) => {
  const area = { x: PAGE_MARGIN_PX, width: A4.width - 2 * PAGE_MARGIN_PX };
  const imageHeight = (area.width * 9) / 16;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {image ? (
        <Img src={image} style={{ position: 'absolute', left: area.x, top: PAGE_MARGIN_PX + 80, width: area.width, height: imageHeight, objectFit: 'cover', borderRadius: 60 }} />
      ) : null}
      <div style={{ position: 'absolute', left: area.x + 40, right: area.x + 40, top: PAGE_MARGIN_PX + 180 + imageHeight, fontFamily: textFont, fontSize: 96, lineHeight: 1.55, color: INK }}>{text}</div>
      <div style={{ position: 'absolute', bottom: PAGE_MARGIN_PX + FOOTER_PX, width: '100%', textAlign: 'center', fontFamily: titleFont, fontSize: 70, color: SOFT }}>{pageNumber}</div>
    </AbsoluteFill>
  );
};

const TitlePage: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, #FFF6E4 0%, #FFE0EA 100%)', alignItems: 'center', paddingTop: 500 }}>
    <Logo tinggi={260} />
    <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 180, color: ACCENT, textAlign: 'center', margin: '160px 160px 0', lineHeight: 1.15 }}>{title}</div>
    <div style={{ fontFamily: textFont, fontSize: 80, color: SOFT, marginTop: 60, textAlign: 'center', padding: '0 200px' }}>{subtitle}</div>
    <div style={{ position: 'absolute', bottom: PAGE_MARGIN_PX + FOOTER_PX + 40, display: 'flex', alignItems: 'flex-end', gap: 20 }}>
      <CharacterFigure id="mother" expression="happy" bicara={false} tinggi={1000} lihatX={1} diam />
      <CharacterFigure id="mamas" expression="happy" bicara={false} tinggi={720} lambai diam />
    </div>
  </AbsoluteFill>
);

/** One A4 page of a product. */
export const ProductPage: React.FC<ProductPageProps> = ({ spec, productTitle, channelName }) => {
  let body: React.ReactNode;
  if (spec.kind === 'poster') body = <PosterPage poster={spec.poster} />;
  else if (spec.kind === 'story') body = <StoryPage {...spec} />;
  else if (spec.kind === 'title') body = <TitlePage {...spec} />;
  else if (spec.kind === 'flashcards') {
    body = (
      <>
        <Header title={productTitle} subtitle="Gunting, lipat di garis putus-putus, lalu lem bagian belakangnya" />
        <FlashcardsPage cards={spec.cards} />
      </>
    );
  } else if (spec.kind === 'worksheet') {
    const { page } = spec;
    const subtitle = 'instruction' in page ? page.instruction : undefined;
    body = (
      <>
        <Header title={page.title} subtitle={subtitle} />
        {page.type === 'tracing' ? <TracingPage page={page} /> : null}
        {page.type === 'matching' ? <MatchingPage page={page} /> : null}
        {page.type === 'coloring' ? <ColoringPage page={page} /> : null}
        {page.type === 'quiz' ? <QuizPage page={page} /> : null}
      </>
    );
  }
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {body}
      <Footer channelName={channelName} />
    </AbsoluteFill>
  );
};

export type ProductCoverProps = {
  title: string;
  typeLabel: string;
  /** Preview of the first page, shown tilted on the cover. */
  preview?: string;
  points: string[];
  characterLooks?: CharacterLooks;
  faceStyle?: FaceStyle;
};

/** A type label longer than this is set smaller so it never runs into the logo. */
const LONG_LABEL_CHARS = 16;

/** COVER_SIZE×COVER_SIZE marketplace cover: title, type, a page preview and the faceless characters. */
export const COVER_SIZE = 1600;

export const ProductCover: React.FC<ProductCoverProps> = ({ title, typeLabel, preview, points }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(circle at 30% 30%, #FFF6E4 0%, #FFE0EA 60%, #F7B9CD 100%)' }}>
    <div style={{ position: 'absolute', left: 90, top: 80 }}>
      <Logo tinggi={150} />
    </div>
    <div style={{ position: 'absolute', right: 90, top: 100, maxWidth: 640, textAlign: 'center', background: ACCENT, color: '#FFFFFF', fontFamily: titleFont, fontSize: typeLabel.length > LONG_LABEL_CHARS ? 46 : 64, fontWeight: 700, padding: '18px 44px', borderRadius: 60 }}>
      {typeLabel}
    </div>
    {/* title and selling points flow down together, so a long title never runs into them */}
    <div style={{ position: 'absolute', left: 90, top: 290, width: 760, display: 'flex', flexDirection: 'column', gap: 36 }}>
      <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: coverTitleSize(title), color: INK, lineHeight: 1.1 }}>{title}</div>
      <div style={{ fontFamily: textFont, fontSize: 46, color: INK }}>
        {points.slice(0, 3).map((point, i) => (
          <div key={i} style={{ marginBottom: 14 }}>
            ✅ {point}
          </div>
        ))}
      </div>
    </div>
    {preview ? (
      <Img
        src={preview}
        style={{ position: 'absolute', right: 120, top: 330, width: 620, height: (620 * A4.height) / A4.width, objectFit: 'cover', borderRadius: 24, transform: 'rotate(4deg)', boxShadow: '0 30px 80px rgba(0,0,0,0.25)', border: '10px solid #FFFFFF' }}
      />
    ) : null}
    <div style={{ position: 'absolute', left: 110, bottom: 0, display: 'flex', alignItems: 'flex-end' }}>
      <CharacterFigure id="mother" expression="happy" bicara={false} tinggi={440} lihatX={1} diam />
      <CharacterFigure id="mamas" expression="happy" bicara={false} tinggi={320} lambai diam />
    </div>
    <div style={{ position: 'absolute', right: 90, bottom: 70, fontFamily: textFont, fontSize: 46, color: INK, background: '#FFFFFFCC', padding: '14px 30px', borderRadius: 30 }}>
      PDF siap cetak · produk digital
    </div>
  </AbsoluteFill>
);
