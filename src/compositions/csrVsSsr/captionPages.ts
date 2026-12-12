import type { CaptionCue } from "../../types/video";

/** Written by scripts/caption-align.py next to the imported narration. */
export type CaptionPagesDoc = {
  projectId: string;
  pages: { segmentId: string; text: string; startMs: number; endMs: number; pauseMs?: number }[];
};

const squash = (s: string) => s.replace(/\s+/g, "");

/**
 * Replaces one-cue-per-block captions with the pause-aligned pages. It refuses anything that would
 * change the approved text or leave the block's own timing, so a stale file fails loudly.
 * Page ids are `<segmentId>#<index>`.
 */
export const pagesToCues = (segmentCues: readonly CaptionCue[], doc: CaptionPagesDoc, introMs = 0): CaptionCue[] => {
  const out: CaptionCue[] = [];
  let used = 0;
  for (const cue of segmentCues) {
    const pages = doc.pages.filter((p) => p.segmentId === cue.id);
    const fail = (why: string): never => {
      throw new Error(`caption-pages.json does not match the narration (${cue.id}: ${why}). Run: npm run captions:csr`);
    };
    if (pages.length === 0) {
      fail("no pages");
    }
    if (squash(pages.map((p) => p.text).join("")) !== squash(cue.text)) {
      fail("text differs");
    }
    if (pages[0].startMs + introMs !== cue.startMs || pages[pages.length - 1].endMs + introMs !== cue.endMs) {
      fail("block timing differs");
    }
    pages.forEach((p, i) => {
      if (p.endMs <= p.startMs || (i > 0 && p.startMs !== pages[i - 1].endMs)) {
        fail("pages are not contiguous");
      }
      out.push({ id: `${cue.id}#${i}`, text: p.text, startMs: p.startMs + introMs, endMs: p.endMs + introMs, timing: "actual" });
    });
    used += pages.length;
  }
  if (used !== doc.pages.length) {
    throw new Error("caption-pages.json has pages for unknown segments. Run: npm run captions:csr");
  }
  return out;
};
