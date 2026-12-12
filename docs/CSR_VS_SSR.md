# Production video 001: Client-Side Rendering vs Server-Side Rendering

Composition `CSRvsSSR` (Studio folder `Production`), 1080×1920, 30 fps. The V2 preview uses 211.021 s of imported narration plus the existing 1.2 s end hold. At 30 fps this is 6,367 frames (212.233 s). Studio displays the duration as `03:32.07` (seconds and frames).

## Files

| What | Where |
| --- | --- |
| V2 narration ZIP (private, git-ignored) | `narration/csr-vs-ssr-v2.zip` |
| V1 narration backup | `narration/csr-vs-ssr.zip` and `public/private/csr-vs-ssr/` |
| Active imported narration and captions (private, git-ignored) | `public/private/csr-vs-ssr-v2/` |
| Storyboard, captions and keywords | `src/compositions/csrVsSsr/config.ts` |
| Story timing | `src/compositions/csrVsSsr/timeline.ts` |
| Positions | `src/compositions/csrVsSsr/geometry.ts` (tokens: `src/config/spacing.ts`) |
| Pictures | `src/compositions/csrVsSsr/stage/` |
| Presenter appearances | `src/compositions/csrVsSsr/presenterTrack.ts` |
| Reusable web illustrations | `src/components/web/` |
| V2 output (after preview approval) | `out/csr-vs-ssr-v2.mp4` |

## Commands

```bash
npm run narration:import -- narration/csr-vs-ssr-v2.zip --out public/private  # once per local setup
npm run captions:csr      # split long captions at detected pauses (Python 3 and NumPy)
npm run studio            # http://localhost:3000/CSRvsSSR
npm run test:csr

# Run after the owner approves the preview:
npm run render:csr
npm run probe:csr
```

## Rendering on the Mac

Studio's Render button works with the browser set in `remotion.config.ts` (installed Google Chrome). The previous export is `out/csr-vs-ssr-final.mp4` (CRF 16). The V2 render and probe commands target `out/csr-vs-ssr-v2.mp4`.

## Captions

Captions end at y 1620 (46 px, weight 600, emerald terms heavier); layout rules are in [VISUAL_STORYTELLING.md](VISUAL_STORYTELLING.md). The package times whole narration blocks only. `scripts/caption-align.py` splits a long block **only where the audio has a real silence** next to a requested break (`captionBreaks.json`). Text is never changed and no time is invented. The V2 WAV yields 42 pages across 25 blocks. The original SRT, VTT and script are preserved. Pause candidates are matched to the requested breaks by position, so listen once to confirm those matches. The V2 package contains block timing and no word timing. The E-commerce / News Website caption in p020 can occupy four lines.

## V2 synchronization

The first block of each section supplies the section start. Within blocks, the visual beats in `timeline.ts` use measured caption-page boundaries where available and chosen fractions of each block for the remaining action. The fractions describe choreography.

| Section | V2 start | Visual beats |
| --- | ---: | --- |
| Hook (p001–p002) | 0:00.000 | Full names, abbreviations, comparison question and presenter reaction |
| CSR (p003–p007) | 0:15.240 | JavaScript builds the UI; request and HTML/CSS/JS; API and data; product fields appear in order; browser recap |
| SSR (p008–p012) | 0:57.365 | Rendering moves to the server; request, query, HTML and response; content appears before JavaScript; button becomes interactive, then Hydration is named |
| Differences (p013–p018) | 1:44.944 | Performance setup, CSR and SSR step sequences, server work, both SEO paths and the qualification |
| Use cases (p019–p022) | 2:31.139 | Internal apps and public pages, then SSR product content and CSR cart behavior in the same app |
| Takeaway (p023–p025) | 3:09.116 | Initial content question, browser/server recap, final recommendation and hold |

The five presenter appearances follow these same beats. The scene boundaries are sync information for the continuous stage.

## Narration

`narration.wav` is the only sound, used as one continuous track from frame 0: no splitting, added silence, speed or pitch change, compression, normalisation, music or effects. The video encodes it to AAC; the final 1.2 s is silence.

## Two-step render (when the machine with the private files cannot run a browser)

The picture needs only code and timing. The photos and voice are added where they live.

1. Where a browser works, render the picture without presenter or sound, using the real `timing.json` and `caption-pages.json` and a silent `narration.wav` of the same length:
   `npx remotion render src/index.ts CSRvsSSR out/csr-v2-picture.mp4 --props='{"presenter":"none"}' --muted --crf=15`
2. `npm run presenter:csr:track` writes `out/csr-v2-presenter-track.json` from the same function the on-screen presenter uses.
3. On the owner's machine: `python3 scripts/composite-presenter.py video out/csr-v2-picture.mp4 0 6367 out/csr-v2-part-0.mp4` (can be done in several ranges), then `python3 scripts/composite-presenter.py join out/csr-vs-ssr-v2.mp4 out/csr-v2-part-0.mp4`.

The photos are only scaled and positioned (same bottom fade and cross-fade as on screen), never retouched.

## Technical wording used on screen

Diagram labels are English; the only Khmer on screen is the narration's own captions. Statements are deliberately limited: CSR *may* need an extra data request and SEO step; SSR still uses JavaScript; neither is always faster or better; the performance picture is marked as a concept, not a benchmark.

## Review checklist

- [ ] Watch once with sound: pictures arrive with the words.
- [ ] Caption page changes land on pauses.
- [ ] Khmer wraps and reads naturally on a phone.
- [ ] Presenter size and reactions feel right.
- [ ] Nothing important hides under the platform's buttons (check in a Reels or TikTok preview).
- [ ] The example products and prices are acceptable.
