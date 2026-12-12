#!/usr/bin/env python3
"""
Pause-based caption splitting for long narration blocks.

The narration package only times whole blocks. This tool looks for REAL silences inside a block, in
the audio itself, and splits that block's caption where a silence coincides with a break the video
asks for (usually after a sentence). It never invents a time: if no suitable silence exists, the
block stays whole. It never changes the audio or the caption text.

Which silence belongs to which break is a match by position, so the result still needs one listen.

  python3 scripts/caption-align.py public/private/csr-vs-ssr-v2 src/compositions/csrVsSsr/captionBreaks.json
  -> writes <package>/caption-pages.json  (private: git-ignored with the package)

Needs numpy. PCM WAV only (16 or 24 bit).
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

THRESHOLD_DB = -30.0   # 10 ms RMS below this counts as silence
MIN_PAUSE_MS = 100
STRONG_PAUSE_MS = 300
EDGE_MS = 300          # ignore silence right at the start or end of a block
MAX_OFFSET = 0.12      # silence centre vs break position, as a fraction of the block
LEAD_MS = 80           # switch captions this long before speech resumes


def read_mono(path: Path):
    with wave.open(str(path)) as w:
        rate, width, channels = w.getframerate(), w.getsampwidth(), w.getnchannels()
        raw = w.readframes(w.getnframes())
    if width == 2:
        samples = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768
    elif width == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        samples = np.where(v >= 1 << 23, v - (1 << 24), v).astype(np.float64) / (1 << 23)
    else:
        raise SystemExit(f"unsupported sample width: {width * 8} bit")
    return samples.reshape(-1, channels).mean(axis=1), rate


def silences(db, start_ms, end_ms):
    """Silent runs inside a block, as (start, end) ms relative to the block."""
    seg = db[start_ms // 10 : end_ms // 10]
    runs, i = [], 0
    while i < len(seg):
        if seg[i] < THRESHOLD_DB:
            j = i
            while j < len(seg) and seg[j] < THRESHOLD_DB:
                j += 1
            if runs and i * 10 - runs[-1][1] <= 20:   # join runs split by a click
                runs[-1][1] = j * 10
            else:
                runs.append([i * 10, j * 10])
            i = j
        else:
            i += 1
    dur = end_ms - start_ms
    return [(a, b) for a, b in runs if b - a >= MIN_PAUSE_MS and a > EDGE_MS and b < dur - EDGE_MS]


def squash(text):
    return "".join(text.split())


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    package, breaks_file = Path(sys.argv[1]), Path(sys.argv[2])
    timing = json.loads((package / "timing.json").read_text(encoding="utf-8"))
    breaks = json.loads(breaks_file.read_text(encoding="utf-8"))["breaks"]
    samples, rate = read_mono(package / timing["audio"]["file"])
    hop = rate // 100
    count = len(samples) // hop
    frames = samples[: count * hop].reshape(count, hop)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-9)

    unknown = set(breaks) - {s["id"] for s in timing["segments"]}
    if unknown:
        raise SystemExit(f"breaks name unknown segments: {sorted(unknown)}")

    pages, report = [], []
    for seg in timing["segments"]:
        text = seg.get("captionText") or seg["text"]
        dur = seg["endMs"] - seg["startMs"]
        found = silences(db, seg["startMs"], seg["endMs"])
        cuts = []  # (char index, switch ms, pause length)
        cursor = 0
        for anchor in breaks.get(seg["id"], []):
            at = text.find(anchor, cursor)
            if at < 0:
                raise SystemExit(f'{seg["id"]}: break text not found in the caption: {anchor!r}')
            index = at + len(anchor)
            cursor = index
            expected = index / len(text)
            after = cuts[-1][1] - seg["startMs"] if cuts else 0
            near = [(a, b) for a, b in found if abs((a + b) / 2 / dur - expected) <= MAX_OFFSET and b - LEAD_MS > after + 500]
            if not near:
                report.append(f'{seg["id"]}  NOT SPLIT after {anchor.strip()[-18:]!r}: no silence near {expected:.2f}')
                continue
            a, b = max(near, key=lambda r: r[1] - r[0])
            length = b - a
            cuts.append((index, seg["startMs"] + b - LEAD_MS, length))
            strength = "strong" if length >= STRONG_PAUSE_MS else "weak"
            report.append(f'{seg["id"]}  split at +{b - LEAD_MS:>5} ms  silence {length:>3} ms ({strength}), position {(a + b) / 2 / dur:.2f} vs text {expected:.2f}')
        starts = [(0, seg["startMs"], None)] + cuts
        pieces = []
        for k, (index, ms, pause) in enumerate(starts):
            next_index = starts[k + 1][0] if k + 1 < len(starts) else len(text)
            end = starts[k + 1][1] if k + 1 < len(starts) else seg["endMs"]
            pieces.append({"segmentId": seg["id"], "text": text[index:next_index].strip(), "startMs": ms, "endMs": end,
                           **({"pauseMs": pause} if pause else {})})
        assert squash("".join(p["text"] for p in pieces)) == squash(text), f'{seg["id"]}: caption text would change'
        pages.extend(pieces)

    out = {
        "projectId": timing["projectId"],
        "audioSha256": (timing["audio"].get("metadata") or {}).get("sha256"),
        "method": f"silence below {THRESHOLD_DB} dBFS (>= {MIN_PAUSE_MS} ms) matched to break positions; times are on the narration timeline",
        "pages": pages,
    }
    (package / "caption-pages.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\n".join(report))
    print(f"{len(timing['segments'])} blocks -> {len(pages)} caption pages: {package / 'caption-pages.json'}")


if __name__ == "__main__":
    main()
