#!/usr/bin/env python3
"""
Adds the presenter and the original narration to a picture-only render, entirely on this machine.

Why: the picture can be rendered anywhere (no private files needed), while the owner's photos and
voice never leave this machine. The photos are only scaled and placed, never retouched. The narration
is encoded to AAC once and otherwise untouched; the extra tail of the video is silence.

  python3 scripts/composite-presenter.py video  <picture.mp4> <start> <count> <part.mp4>
  python3 scripts/composite-presenter.py join   <out.mp4> <part.mp4> ...

The track comes from out/csr-v2-presenter-track.json (npm run presenter:csr:track).
Needs ffmpeg, numpy and Pillow.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1080, 1920
POSES = Path("public/presenters/personal")
TRACK = Path("out/csr-v2-presenter-track.json")
AUDIO = Path("public/private/csr-vs-ssr-v2/narration.wav")


def load_pose(name, cache={}):
    if name not in cache:
        rgba = np.asarray(Image.open(POSES / f"{name}.png").convert("RGBA"), dtype=np.float32) / 255
        rgba = rgba.copy()
        rgba[..., :3] *= rgba[..., 3:]  # premultiply, so resampling has no dark fringe
        cache[name] = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), "RGBA")
    return cache[name]


def draw(frame, state, fade_start):
    """Alpha-composites one presenter state onto an RGB uint8 frame, in place."""
    left, top = state["left"], state["top"] + state["dy"]
    width, height = state["width"], state["height"]
    x0, y0 = int(np.floor(left)), int(np.floor(top))
    x1, y1 = int(np.ceil(left + width)), int(np.ceil(top + height))
    bw, bh = x1 - x0, y1 - y0
    group = np.zeros((bh, bw, 4), dtype=np.float32)
    for layer in state["layers"]:
        picture = load_pose(layer["pose"])
        sx, sy = picture.width / width, picture.height / height
        placed = picture.transform((bw, bh), Image.Transform.AFFINE, (sx, 0, (x0 - left) * sx, 0, sy, (y0 - top) * sy), resample=Image.Resampling.BICUBIC)
        src = np.asarray(placed, dtype=np.float32) / 255 * layer["alpha"]
        group = src + group * (1 - src[..., 3:])
    rows = (np.arange(bh, dtype=np.float32) + y0 + 0.5 - top) / height
    mask = np.clip((1 - rows) / (1 - fade_start), 0, 1) * state["opacity"]
    group *= mask[:, None, None]
    cx0, cy0, cx1, cy1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    part = group[cy0 - y0 : cy1 - y0, cx0 - x0 : cx1 - x0]
    below = frame[cy0:cy1, cx0:cx1].astype(np.float32)
    frame[cy0:cy1, cx0:cx1] = np.clip(part[..., :3] * 255 + below * (1 - part[..., 3:]) + 0.5, 0, 255).astype(np.uint8)


def colour_of(source):
    """The picture's YUV matrix and range, so decoding gives back the rendered colours."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_space,color_range,pix_fmt", "-of", "json", source],
        check=True, capture_output=True, text=True).stdout
    stream = json.loads(out)["streams"][0]
    matrix = "bt709" if stream.get("color_space") == "bt709" else "bt601"
    full = stream.get("color_range") == "pc" or stream.get("pix_fmt", "").startswith("yuvj")
    return matrix, "pc" if full else "tv"


def video(source, start, count, output):
    track = json.loads(TRACK.read_text())
    count = min(count, track["total"] - start)
    matrix, levels = colour_of(source)
    reader = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-ss", f"{start / track['fps']:.6f}", "-i", source, "-frames:v", str(count),
         "-vf", f"scale=in_color_matrix={matrix}:in_range={levels}:out_range=pc:flags=accurate_rnd+full_chroma_int,format=rgb24", "-f", "rawvideo", "-"],
        stdout=subprocess.PIPE)
    writer = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(track["fps"]), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709:in_range=pc:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", output],
        stdin=subprocess.PIPE)
    size = W * H * 3
    for i in range(count):
        raw = reader.stdout.read(size)
        if len(raw) != size:
            raise SystemExit(f"picture ended early at frame {start + i}")
        states = track["frames"][start + i]
        if states:
            frame = np.frombuffer(raw, dtype=np.uint8).reshape(H, W, 3).copy()
            for state in states:
                draw(frame, state, track["fadeStart"])
            raw = frame.tobytes()
        writer.stdin.write(raw)
    writer.stdin.close()
    if writer.wait() or reader.wait():
        raise SystemExit("ffmpeg failed")
    print(f"{output}: frames {start}..{start + count - 1}")


def join(output, parts):
    track = json.loads(TRACK.read_text())
    seconds = track["total"] / track["fps"]
    listing = Path(output).with_suffix(".parts.txt")
    listing.write_text("".join(f"file '{Path(p).resolve()}'\n" for p in parts))
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-i", str(AUDIO),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "apad", "-c:a", "aac", "-b:a", "256k", "-t", f"{seconds:.6f}",
         "-movflags", "+faststart", output],
        check=True)
    print(f"{output}: {seconds:.3f} s")


if __name__ == "__main__":
    if len(sys.argv) == 6 and sys.argv[1] == "video":
        video(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
    elif len(sys.argv) >= 4 and sys.argv[1] == "join":
        join(sys.argv[2], sys.argv[3:])
    else:
        raise SystemExit(__doc__)
