import { msToFrames } from "../../lib/frames";
import type { ResolvedVideo } from "../../types/video";

/**
 * Timing of the visual story.
 *
 * Two kinds of anchor, and the difference matters:
 *  - MEASURED: the start of a narration block (`at(id)`), and the start of a caption page
 *    (`page(id, n)`), which sits on a real silence found in the audio.
 *  - APPROXIMATE: `at(id, fraction)` places a visual part-way through a block. It is choreography,
 *    not speech alignment: nothing here claims to follow a particular word.
 */
export type Anchors = {
  at: (segment: string, fraction?: number) => number;
  /** Start of caption page `n` of a block; falls back to `fraction` of the block without pages. */
  page: (segment: string, n: number, fraction: number) => number;
  end: (segment: string) => number;
  /** Length of the whole video in frames. */
  total: number;
};

export const SEGMENT_IDS = Array.from({ length: 25 }, (_, i) => `p${String(i + 1).padStart(3, "0")}`);

export const anchorsFrom = (resolved: Pick<ResolvedVideo, "narration" | "cues" | "durationInFrames">, fps: number): Anchors => {
  const total = resolved.durationInFrames;
  // Silent preview (no private narration): spread the blocks evenly so the picture can still be reviewed.
  const segments = new Map(
    resolved.narration
      ? resolved.narration.segments.map((s) => [s.id, { from: s.from, to: s.to }])
      : SEGMENT_IDS.map((id, i) => [id, { from: Math.round((i * total) / 25), to: Math.round(((i + 0.96) * total) / 25) }]),
  );
  const get = (id: string) => {
    const s = segments.get(id);
    if (!s) {
      throw new Error(`The storyboard needs narration block "${id}", which this narration does not have.`);
    }
    return s;
  };
  const at = (id: string, fraction = 0) => {
    const s = get(id);
    return Math.round(s.from + (s.to - s.from) * fraction);
  };
  return {
    at,
    page: (id, n, fraction) => {
      const cue = resolved.cues.find((c) => c.id === `${id}#${n}`);
      return cue ? msToFrames(cue.startMs, fps) : at(id, fraction);
    },
    end: (id) => get(id).to,
    total,
  };
};

/** V2 visual beats in story order. Within-block fractions leave room for each mechanical step. */
export const planEvents = (a: Anchors) => ({
  hook: {
    csrName: a.at("p001", 0.28),
    ssrName: a.at("p001", 0.46),
    shortNames: a.page("p001", 1, 0.72),
    question: a.at("p002"),
    whenQuestion: a.at("p002", 0.5),
    explore: a.page("p002", 1, 0.72),
  },
  csr: {
    start: a.at("p003") - 10,
    javascript: a.at("p003", 0.46),
    builds: a.at("p003", 0.64),
    visit: a.at("p004", 0.02),
    serverIn: a.at("p004", 0.1),
    request: a.page("p004", 1, 0.34),
    html: a.at("p004", 0.64),
    css: a.at("p004", 0.79),
    js: a.at("p004", 0.89),
    shell: a.at("p005", 0.02),
    execute: a.page("p005", 1, 0.46),
    apiRequest: a.at("p005", 0.72),
    query: a.at("p005", 0.83),
    rows: a.at("p005", 0.93),
    json: a.at("p006", 0.02),
    cardFrames: a.at("p006", 0.54),
    names: a.at("p006", 0.7),
    prices: a.at("p006", 0.78),
    images: a.at("p006", 0.87),
    done: a.at("p007"),
    named: a.page("p007", 1, 0.62),
  },
  ssr: {
    question: a.at("p008"),
    move: a.at("p008", 0.2),
    define: a.page("p008", 1, 0.32),
    request: a.at("p009", 0.1),
    query: a.at("p009", 0.3),
    rows: a.at("p009", 0.43),
    render: a.page("p009", 1, 0.54),
    send: a.at("p009", 0.87),
    visible: a.at("p010", 0.16),
    beforeJs: a.at("p010", 0.56),
  },
  hydration: {
    start: a.at("p011"),
    loading: a.at("p011", 0.25),
    tap: a.at("p011", 0.76),
    frameworks: a.at("p012", 0.08),
    arrive: a.page("p012", 1, 0.33),
    label: a.at("p012", 0.53),
    click: a.at("p012", 0.77),
    named: a.at("p012", 0.9),
  },
  performance: {
    start: a.at("p013"),
    title: a.page("p013", 1, 0.7),
    csr: [a.at("p014", 0.09), a.page("p014", 1, 0.48), a.at("p014", 0.7), a.at("p014", 0.86), a.end("p014")],
    ssr: [0.07, 0.22, 0.36, 0.45, 0.61].map((f) => a.at("p015", f)),
    serverWork: a.page("p015", 1, 0.65),
  },
  seo: {
    start: a.at("p016"),
    csrCrawl: a.page("p016", 1, 0.2),
    csrRunJs: a.at("p016", 0.58),
    csrFound: a.at("p016", 0.88),
    ssrCrawl: a.at("p017", 0.12),
    ssrFound: a.at("p017", 0.66),
    notFaster: a.at("p018", 0.25),
    canSeo: a.at("p018", 0.65),
  },
  uses: {
    start: a.at("p019"),
    dashboard: a.page("p019", 1, 0.32),
    internal: a.page("p019", 2, 0.58),
    tasks: a.at("p019", 0.68),
    csrFit: a.page("p019", 3, 0.88),
    ssrStart: a.at("p020"),
    shop: a.at("p020", 0.17),
    news: a.at("p020", 0.33),
    pages: a.at("p020", 0.53),
    ssrFit: a.at("p020", 0.87),
  },
  combine: {
    start: a.at("p021"),
    frameworks: a.page("p021", 1, 0.27),
    regions: a.at("p021", 0.72),
    ssr: a.at("p022", 0.18),
    csr: a.at("p022", 0.54),
    add: a.at("p022", 0.83),
  },
  takeaway: {
    start: a.at("p023"),
    where: a.at("p023", 0.53),
    csr: a.at("p024", 0.1),
    ssr: a.at("p024", 0.47),
    send: a.at("p024", 0.78),
    neither: a.at("p025"),
    choose: a.page("p025", 1, 0.4),
  },
  total: a.total,
});

export type Events = ReturnType<typeof planEvents>;
