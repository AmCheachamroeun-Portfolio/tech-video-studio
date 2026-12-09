#!/usr/bin/env python3
"""
Local background removal for a 3x2 reaction sheet. Nothing is uploaded anywhere.

Usage (from the project root). Output: public/presenters/personal/<pose>.png (git-ignored):
    python3 scripts/presenter-cutout.py [--source <sheet.png>] [--out public/presenters/personal]
                                         [--preview] [--debug]

Needs: python3, numpy, opencv-python (cv2). The source sheet is only read, never written.

Plain-language summary:
  1. Cut the sheet into six cells and trim the white divider lines.
  2. Learn the smooth grey backdrop colour of each cell (it has a faint gradient).
  3. Separate person from backdrop (GrabCut seeded by colour distance).
  4. Compute soft edges by "un-mixing" each edge pixel into backdrop colour + person colour, so hair keeps
     fine strands and no grey halo is left; edge colours are decontaminated the same way.
  5. Give every pose the same head size and head position on one shared canvas.
Faces are never redrawn or retouched: pixels are only cut out, scaled by one uniform factor and positioned.
"""
import argparse
import json
import os
import sys

import cv2
import numpy as np

# Reading order of the sheet: top row, then bottom row.
POSES = ["neutral", "thinking", "pointUpRight", "surprised", "explaining", "confident"]
CANVAS_W, CANVAS_H = 520, 640      # shared canvas width; height is trimmed to the shortest pose below
HEAD_X = CANVAS_W // 2             # where the head centre lands
HEAD_TOP = 22                      # where the top of the hair lands
TARGET_HAIR_W = 160                # normalised hair width (px) measured below the crown


def runs(arr, size, thr=235):
    idx = [i for i, v in enumerate(arr) if v > thr]
    groups, cur = [], []
    for i in idx:
        if cur and i - cur[-1] > 2:
            groups.append(cur)
            cur = []
        cur.append(i)
    if cur:
        groups.append(cur)
    return [(g[0], g[-1]) for g in groups if 0 < g[0] < size - 1]


def cells(img):
    g = img.astype(np.float32).mean(2)
    h, w = g.shape
    cols = runs(g[int(h * .1):int(h * .45)].min(0), w)
    rows = runs(g[:, int(w * .1):int(w * .3)].min(1), h)
    if len(cols) == 2 and len(rows) == 1:
        xe = [(0, cols[0][0] - 1), (cols[0][1] + 2, cols[1][0] - 1), (cols[1][1] + 2, w - 1)]
        ye = [(0, rows[0][0] - 1), (rows[0][1] + 2, h - 1)]
    else:  # fall back to an even grid with a safety margin
        xe = [(3 + i * w // 3, (i + 1) * w // 3 - 3) for i in range(3)]
        ye = [(3 + i * h // 2, (i + 1) * h // 2 - 3) for i in range(2)]
    t = 4  # trim a few more pixels beside the dividers: they bleed a little into the neighbouring picture
    out = []
    for yi, (y0, y1) in enumerate(ye):
        for xi, (x0, x1) in enumerate(xe):
            ya = y0 + (t if yi > 0 else 0)
            yb = y1 - (t if yi < len(ye) - 1 else 0)
            xa = x0 + (t if xi > 0 else 0)
            xb = x1 - (t if xi < len(xe) - 1 else 0)
            out.append(img[ya:yb + 1, xa:xb + 1].copy())
    return out


def fit_background(lab, seed):
    """Quadratic surface per Lab channel, fitted to backdrop pixels (robust, iterated)."""
    h, w = lab.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xn, yn = xx / w - .5, yy / h - .5
    A = np.stack([np.ones_like(xn), xn, yn, xn * yn, xn * xn, yn * yn], -1).reshape(-1, 6)
    bgmask = seed.copy()
    for _ in range(4):
        idx = np.flatnonzero(bgmask.reshape(-1))
        if len(idx) > 6000:
            idx = idx[:: len(idx) // 6000]
        model = np.zeros((h * w, 3), np.float32)
        for c in range(3):
            co, *_ = np.linalg.lstsq(A[idx], lab.reshape(-1, 3)[idx, c], rcond=None)
            model[:, c] = A @ co
        model = model.reshape(h, w, 3)
        d = np.linalg.norm(lab - model, axis=2)
        bgmask = d < 7
    return model, d


def cutout(bgr, debug_prefix=None):
    h, w = bgr.shape[:2]
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    # Backdrop seeds: the top strip and the side margins, over the full height, but only where the colour
    # is close to the typical backdrop colour (the body touches the side margins near the bottom).
    strip = np.zeros((h, w), bool)
    strip[:12, :] = True
    strip[:, :12] = True
    strip[:, -12:] = True
    ref = np.median(lab[:12, :].reshape(-1, 3), axis=0)
    seed = strip & (np.linalg.norm(lab - ref, axis=2) < 16)
    model, d = fit_background(lab, seed)

    gc = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    gc[d < 5] = cv2.GC_BGD
    gc[d > 12] = cv2.GC_PR_FGD
    gc[cv2.erode((d > 28).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = cv2.GC_FGD
    gc[:6, :] = cv2.GC_BGD
    cv2.grabCut(bgr, gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    mask = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)).astype(np.uint8)

    n, lbl, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if n > 1:
        keep = np.zeros_like(mask)
        order = np.argsort(-stats[1:, cv2.CC_STAT_AREA]) + 1
        main_area = stats[order[0], cv2.CC_STAT_AREA]
        for k in order:
            if stats[k, cv2.CC_STAT_AREA] >= max(400, main_area * 0.02):
                keep[lbl == k] = 1
        mask = keep
    # The white shirt and pocket square are almost the backdrop colour, so backdrop-coloured pockets that the
    # person encloses and that lie deep inside the body are person. Small gaps right at the edge (between
    # fingers, beside cuffs) stay backdrop.
    rows_ = np.flatnonzero(mask.any(1))
    top_ = int(rows_[0]) if len(rows_) else 0
    xs_ = np.flatnonzero(mask[min(top_ + 60, h - 1)])
    cx_ = float(xs_.mean()) if len(xs_) else w / 2

    def in_torso(ys, xs):
        return (abs(xs.mean() - cx_) < 100) and (ys.mean() > top_ + 130)

    bg0 = (1 - mask).astype(np.uint8)
    bg_core = cv2.erode(bg0, np.ones((3, 3), np.uint8), iterations=3)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(bg_core, connectivity=4)
    edge_labels = set(np.unique(np.concatenate([lbl[0, :], lbl[:, 0], lbl[:, -1]]))) - {0}
    outer0 = np.isin(lbl, list(edge_labels)).astype(np.uint8)
    dist_out = cv2.distanceTransform((outer0 == 0).astype(np.uint8), cv2.DIST_L2, 3)
    keep_labels = set(edge_labels)
    for k in range(1, n):
        if k in keep_labels:
            continue
        comp_ = lbl == k
        if stats[k, cv2.CC_STAT_AREA] < 120 and float(dist_out[comp_].max()) <= 9:
            keep_labels.add(k)               # small pockets right beside the outside backdrop stay backdrop
    outer_bg = np.isin(lbl, list(keep_labels)).astype(np.uint8)
    for _ in range(5):
        outer_bg = cv2.dilate(outer_bg, np.ones((3, 3), np.uint8)) & bg0
    mask = (1 - outer_bg).astype(np.uint8)

    # Small backdrop-coloured patches wedged between fingertips are not person: drop them. Only patches that
    # touch the outside backdrop and are small qualify, so palm highlights, cuffs and the pocket square stay.
    touch = cv2.dilate(outer_bg, np.ones((3, 3), np.uint8), iterations=2) > 0
    touch[-3:, :] = True                 # patches on the flat bottom cut (gap between arm and body)
    near = (mask > 0) & (d < 14)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=8)
    for k in range(1, n):
        comp_ = lbl == k
        if stats[k, cv2.CC_STAT_AREA] < 350 and touch[comp_].any():
            ys, xs = np.nonzero(comp_)
            if not in_torso(ys, xs):
                mask[comp_] = 0

    k3 = np.ones((3, 3), np.uint8)
    core = cv2.erode(mask, k3, iterations=2)       # thin fingers have only a narrow solid core
    outer = cv2.dilate(mask, k3, iterations=3)
    band = (outer > 0) & (core == 0)

    bgf = bgr.astype(np.float32)
    bg_rgb = cv2.cvtColor(np.clip(model, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)

    wgt = core.astype(np.float32)
    num = cv2.GaussianBlur(bgf * wgt[..., None], (0, 0), 3)
    den = cv2.GaussianBlur(wgt, (0, 0), 3)[..., None]
    fg_local = num / np.maximum(den, 1e-4)
    num2 = cv2.GaussianBlur(bgf * wgt[..., None], (0, 0), 14)
    den2 = cv2.GaussianBlur(wgt, (0, 0), 14)[..., None]
    fg_local = np.where(den > 0.02, fg_local, num2 / np.maximum(den2, 1e-4))

    diff = fg_local - bg_rgb
    dn = (diff * diff).sum(2)
    alpha_u = np.clip(((bgf - bg_rgb) * diff).sum(2) / np.maximum(dn, 1e-3), 0, 1)
    soft_mask = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 0.9)
    alpha = np.where(dn > 40 ** 2, alpha_u, soft_mask)
    alpha = np.where(band, alpha, mask.astype(np.float32))
    alpha = np.clip((alpha - 0.06) / 0.88, 0, 1)      # drop the faint veil that causes halos
    alpha = np.where(core > 0, 1.0, alpha)
    alpha = np.where(outer == 0, 0.0, alpha)

    a3 = alpha[..., None]
    fg = np.where(a3 > 0.02, (bgf - (1 - a3) * bg_rgb) / np.maximum(a3, 0.02), fg_local)
    fg = np.clip(fg, 0, 255)
    edge = (alpha > 0) & (alpha < 1)
    fg[edge] = np.clip(0.75 * fg[edge] + 0.25 * fg_local[edge], 0, 255)
    fg = np.where(a3 > 0.98, bgf, fg)

    if debug_prefix:
        cv2.imwrite(debug_prefix + "_d.png", np.clip(d * 6, 0, 255).astype(np.uint8))
        cv2.imwrite(debug_prefix + "_mask.png", (mask * 255).astype(np.uint8))
    return np.dstack([np.clip(fg, 0, 255).astype(np.uint8), np.clip(alpha * 255 + .5, 0, 255).astype(np.uint8)])


def head_metrics(rgba):
    """Crown y, hair centre x and hair width, measured 55 px below the crown."""
    a = rgba[..., 3] > 128
    top = int(np.flatnonzero(a.any(1))[0])
    y = min(top + 55, a.shape[0] - 1)
    dark = (rgba[..., :3].astype(int).sum(2) < 200) & a
    xs = np.flatnonzero(dark[y])
    if len(xs) < 20:
        xs = np.flatnonzero(a[y])
    return top, float((xs[0] + xs[-1]) / 2), float(xs[-1] - xs[0] + 1)


def normalise(rgba):
    top, cx, hw = head_metrics(rgba)
    s = TARGET_HAIR_W / hw
    h, w = rgba.shape[:2]
    f = rgba.astype(np.float32)
    f[..., :3] *= f[..., 3:4] / 255.0             # premultiply so edges stay clean while resizing
    nw, nh = int(round(w * s)), int(round(h * s))
    r = cv2.resize(f, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    a = np.clip(r[..., 3:4], 0, 255)
    r[..., :3] = np.where(a > 0.5, r[..., :3] * 255.0 / np.maximum(a, 0.5), 0)
    r = np.clip(r, 0, 255)
    canvas = np.zeros((CANVAS_H, CANVAS_W, 4), np.float32)
    ox, oy = int(round(HEAD_X - cx * s)), int(round(HEAD_TOP - top * s))
    x0, y0 = max(ox, 0), max(oy, 0)
    sx0, sy0 = x0 - ox, y0 - oy
    cw, ch = min(nw - sx0, CANVAS_W - x0), min(nh - sy0, CANVAS_H - y0)
    canvas[y0:y0 + ch, x0:x0 + cw] = r[sy0:sy0 + ch, sx0:sx0 + cw]
    return np.clip(canvas, 0, 255).astype(np.uint8), s, oy + nh   # last filled row + 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=None)
    ap.add_argument("--out", default="public/presenters/personal")
    ap.add_argument("--preview", action="store_true", help="write contact sheets on mint / dark / black")
    ap.add_argument("--debug", action="store_true")
    ap.add_argument("--webp", action="store_true", help="also write lossy .webp copies")
    args = ap.parse_args()
    cands = [args.source] if args.source else [
        "public/presenters/source/presenter-reactions.png",
        "public/presenters/source/resenter-reactions.png",
    ]
    src = next((c for c in cands if c and os.path.exists(c)), None)
    if not src:
        print("Source sheet not found. Tried:", cands)
        sys.exit(1)
    parts = cells(cv2.imread(src, cv2.IMREAD_COLOR))
    if len(parts) != 6:
        print("Expected 6 cells, got", len(parts))
        sys.exit(1)
    os.makedirs(args.out, exist_ok=True)
    report = {"source": src, "canvas": [CANVAS_W, CANVAS_H], "poses": {}}
    outs, bottoms = {}, {}
    for name, cell in zip(POSES, parts):
        rgba = cutout(cell, os.path.join(args.out, "_dbg_" + name) if args.debug else None)
        norm, s, bottom = normalise(rgba)
        outs[name], bottoms[name] = norm, bottom
        top, cx, hw = head_metrics(rgba)
        report["poses"][name] = {"cell": [cell.shape[1], cell.shape[0]], "scale": round(s, 3),
                                 "hairWidthSrc": round(hw, 1), "crownSrc": top}
        print(f"{name:11s} cell {cell.shape[1]}x{cell.shape[0]}  scale {s:.3f}  hairW {hw:.0f}  crown {top}  bottom {bottom}")
    # Every picture is cut flat at the bottom of its cell, so trim all poses to the same flat bottom.
    height = min(bottoms.values()) - 1
    report["canvas"] = [CANVAS_W, height]
    for name in POSES:
        outs[name] = outs[name][:height]
        cv2.imwrite(os.path.join(args.out, name + ".png"), outs[name], [cv2.IMWRITE_PNG_COMPRESSION, 9])
        if args.webp:
            cv2.imwrite(os.path.join(args.out, name + ".webp"), outs[name], [cv2.IMWRITE_WEBP_QUALITY, 97])
    print("canvas", CANVAS_W, "x", height)
    with open(os.path.join(args.out, "_report.json"), "w") as f:
        json.dump(report, f, indent=2)
    if args.preview:
        pv = os.path.join(args.out, "_preview")
        os.makedirs(pv, exist_ok=True)
        for tag, col in (("mint", (246, 250, 241)), ("dark", (46, 55, 23)), ("black", (0, 0, 0))):   # BGR
            tiles = []
            for name in POSES:
                a = outs[name][..., 3:4].astype(np.float32) / 255
                bgc = np.zeros(outs[name].shape[:2] + (3,), np.float32) + np.array(col, np.float32)
                tiles.append((outs[name][..., :3].astype(np.float32) * a + bgc * (1 - a)).astype(np.uint8))
            cv2.imwrite(os.path.join(pv, f"sheet_{tag}.png"), np.vstack([np.hstack(tiles[:3]), np.hstack(tiles[3:])]))
    print("done ->", args.out)


if __name__ == "__main__":
    main()
