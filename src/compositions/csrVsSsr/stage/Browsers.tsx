import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CardParts, EMPTY_CARD, FULL_CARD, ShopPage } from "../../../components/web/ShopPage";
import { SHOP_URL } from "../../../components/web/products";
import { Window, WINDOW_CHROME } from "../../../components/web/Window";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress, settle } from "../../../lib/animation";
import { Box, box, Key, trackBox } from "../../../lib/keyframes";
import { BROWSER, MINI } from "../geometry";
import type { Events } from "../timeline";
import { ProductPage } from "./ProductPage";

const hidden = (b: Box): Box => ({ ...b, o: 0 });

/** Path of the main browser: hook window → CSR → SSR → hydration → SSR column → shop again → SSR column. */
export const mainBrowserKeys = (e: Events): Key<Box>[] => [
  { at: e.csr.start, to: BROWSER.csr, duration: 28 },
  { at: e.ssr.move, to: BROWSER.ssr, duration: 28 },
  { at: e.hydration.start, to: BROWSER.hydration, duration: 28 },
  { at: e.performance.start, to: BROWSER.compareRight, duration: 28 },
  { at: e.seo.start, to: hidden(BROWSER.compareRight), duration: 18 },
  // Repositioned while invisible, so it can grow out of the e-commerce miniature.
  { at: e.uses.start + 24, to: hidden(MINI.shop), duration: 1 },
  { at: e.combine.start, to: BROWSER.combine, duration: 28 },
  { at: e.takeaway.start, to: BROWSER.takeRight, duration: 28 },
];

/** The second window: the hook's twin, later the CSR column. */
export const twinBrowserKeys = (e: Events): Key<Box>[] => [
  { at: e.csr.start, to: box(700, BROWSER.hookRight.y + 24, BROWSER.hookRight.w, BROWSER.hookRight.h, 0), duration: 18 },
  { at: e.hydration.start + 40, to: hidden(BROWSER.hydration), duration: 1 },
  { at: e.performance.start, to: BROWSER.compareLeft, duration: 28 },
  { at: e.seo.start, to: hidden(BROWSER.compareLeft), duration: 18 },
  { at: e.uses.start + 24, to: hidden(BROWSER.takeLeft), duration: 1 },
  { at: e.takeaway.start + 4, to: BROWSER.takeLeft, duration: 24 },
];

type PageState = { cards: CardParts[]; header: number; interactive: number[]; cartCount: number; added?: number };

const three = <T,>(f: (i: number) => T): T[] => [0, 1, 2].map(f);
const GHOST: CardParts = { ...EMPTY_CARD, frame: 0.4 };

const mixCard = (a: CardParts, b: CardParts, t: number): CardParts => ({
  frame: a.frame + (b.frame - a.frame) * t,
  name: a.name + (b.name - a.name) * t,
  price: a.price + (b.price - a.price) * t,
  image: a.image + (b.image - a.image) * t,
  button: a.button + (b.button - a.button) * t,
});

const loaded = (frame: number, at: number, header = 1): { cards: CardParts[]; header: number } => {
  const t = progress(frame, at, 8, easings.smooth);
  return { cards: three(() => mixCard(GHOST, FULL_CARD, t)), header: header * (0.35 + 0.65 * t) };
};

/** What the main window's page shows. */
export const mainPageState = (frame: number, e: Events): PageState => {
  const state: PageState = { cards: three(() => FULL_CARD), header: 1, interactive: [1, 1, 1], cartCount: 0 };
  if (frame < e.csr.start) {
    return state;
  }
  if (frame < e.ssr.move) {
    // CSR: the finished hook page clears, then the UI is constructed step by step.
    const clear = 1 - progress(frame, e.csr.start + 4, 14, easings.exit);
    if (frame < e.csr.execute) {
      return { ...state, cards: three(() => mixCard(EMPTY_CARD, FULL_CARD, clear)), header: clear };
    }
    const skeleton = progress(frame, e.csr.execute + 6, 16);
    return {
      ...state,
      header: progress(frame, e.csr.cardFrames, 14),
      cards: three((i) => {
        const part = (at: number) => progress(frame, at + i * 6, 14);
        return {
          frame: 0.4 * skeleton + 0.6 * part(e.csr.cardFrames),
          name: part(e.csr.names),
          price: part(e.csr.prices),
          image: part(e.csr.images),
          button: part(e.csr.images + 14),
        };
      }),
    };
  }
  if (frame < e.performance.start) {
    // SSR: a new visit. The page waits, then the whole content arrives at once in the HTML.
    const clear = 1 - progress(frame, e.ssr.move, 16, easings.exit);
    if (frame < e.ssr.visible) {
      return { ...state, cards: three(() => mixCard(GHOST, FULL_CARD, clear)), header: 0.35 + 0.65 * clear, interactive: [0, 0, 0] };
    }
    const click = frame >= e.hydration.click + 6;
    return {
      ...loaded(frame, e.ssr.visible),
      interactive: three((i) => progress(frame, e.hydration.arrive + 26 + i * 14, 8)),
      cartCount: click ? 1 : 0,
      added: click ? 0 : undefined,
    };
  }
  if (frame < e.takeaway.start) {
    const t = progress(frame, e.performance.start, 14, easings.exit);
    if (frame < e.performance.ssr[3]) {
      return { ...state, cards: three(() => mixCard(FULL_CARD, GHOST, t)), header: 1 - 0.65 * t, interactive: [0, 0, 0] };
    }
    return { ...loaded(frame, e.performance.ssr[3]), interactive: three(() => progress(frame, e.performance.ssr[4] + 20, 10)), cartCount: 0 };
  }
  if (frame < e.takeaway.send + 26) {
    return { ...state, cards: three(() => GHOST), header: 0.35 };
  }
  return { ...state, ...loaded(frame, e.takeaway.send + 26) };
};

/** What the twin's page shows. */
export const twinPageState = (frame: number, e: Events): PageState => {
  const state: PageState = { cards: three(() => FULL_CARD), header: 1, interactive: [1, 1, 1], cartCount: 0 };
  if (frame < e.hydration.start) {
    return state;
  }
  if (frame < e.takeaway.start) {
    return frame < e.performance.csr[4]
      ? { ...state, cards: three(() => GHOST), header: 0.35 }
      : { ...state, ...loaded(frame, e.performance.csr[4]) };
  }
  const part = (i: number) => progress(frame, e.takeaway.csr + 22 + i * 7, 14);
  return {
    ...state,
    header: 0.35 + 0.65 * part(0),
    cards: three((i) => mixCard(GHOST, FULL_CARD, part(i))),
  };
};

/** Page area of a window box (inside chrome and border). */
export const pageArea = (b: Box) => ({ x: b.x + 3, y: b.y + 3 + WINDOW_CHROME, width: b.w - 6, height: b.h - WINDOW_CHROME - 6 });

/** The shop page in a window: cross-fades between the wide and narrow layouts as the window resizes. */
const Responsive: React.FC<{ b: Box; state: PageState; wide?: boolean }> = ({ b, state, wide }) => {
  const area = pageArea(b);
  const narrow = wide ? 0 : Math.max(0, Math.min(1, (620 - b.w) / 120));
  const page = (isNarrow: boolean, o: number) =>
    o <= 0.001 ? null : (
      <div style={{ position: "absolute", inset: 0, opacity: o }}>
        <ShopPage width={area.width} height={area.height} narrow={isNarrow} {...state} />
      </div>
    );
  return (
    <>
      {page(false, 1 - narrow)}
      {page(true, narrow)}
    </>
  );
};

export const Browsers: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useTheme().colors;
  const intro = settle(frame, fps, -10, 24);
  const rise = (b: Box): Box => ({ ...b, y: b.y + (1 - intro) * 26 });
  const main = rise(trackBox(frame, BROWSER.hookLeft, mainBrowserKeys(e)));
  const twin = rise(trackBox(frame, BROWSER.hookRight, twinBrowserKeys(e)));
  const takeaway = frame >= e.takeaway.start;
  const combine = progress(frame, e.combine.start + 8, 18) * (1 - progress(frame, e.takeaway.start, 12, easings.exit));

  const success =
    (frame >= e.csr.done && frame < e.ssr.move) ||
    (frame >= e.ssr.visible && frame < e.performance.start) ||
    (frame >= e.performance.ssr[3] && frame < e.seo.start) ||
    frame >= e.takeaway.send + 26;
  const twinSuccess = (frame >= e.performance.csr[4] && frame < e.seo.start) || frame >= e.takeaway.csr + 50;
  const focus = progress(frame, e.csr.done, 14) * (1 - progress(frame, e.ssr.question, 14, easings.exit));

  return (
    <AbsoluteFill>
      <Window box={twin} url={takeaway ? "myshop.example" : SHOP_URL} tone={twinSuccess ? c.success : undefined}>
        <Responsive b={twin} state={twinPageState(frame, e)} wide={takeaway} />
      </Window>
      <Window box={main} url={takeaway ? "myshop.example" : SHOP_URL} tone={success ? c.success : undefined} focus={focus}>
        {combine < 0.999 ? (
          <div style={{ position: "absolute", inset: 0, opacity: 1 - combine }}>
            <Responsive b={main} state={mainPageState(frame, e)} wide={takeaway} />
          </div>
        ) : null}
        {combine > 0.001 ? (
          <div style={{ position: "absolute", inset: 0, opacity: combine }}>
            <ProductPage e={e} width={main.w - 6} height={main.h - WINDOW_CHROME - 6} />
          </div>
        ) : null}
      </Window>
    </AbsoluteFill>
  );
};
