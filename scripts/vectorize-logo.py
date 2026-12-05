#!/usr/bin/env python3
"""
Vectorize the official PEYMANO emblem into clean SVG paths.

The emblem raster supplied by the brand owner is treated as the single source of
truth: its level set is extracted at sub-pixel precision, simplified with
Douglas-Peucker and re-fitted with Catmull-Rom cubic Beziers.  Nothing is
redesigned, cropped, stretched or re-composed — only the fill colour changes
between the exported variants.
"""
import json
import math
import sys

import numpy as np
from PIL import Image
from skimage import measure
from scipy.ndimage import gaussian_filter

SRC = "/tmp/arena-coding-uploads/Persian Play Button Emblem.png"


def build_paths(upsample=3, sigma=1.4, eps=1.4, target=1000.0):
    img = Image.open(SRC).convert("L")
    img = img.resize((img.width * upsample, img.height * upsample), Image.LANCZOS)
    a = np.asarray(img, dtype=np.float32) / 255.0
    a = gaussian_filter(a, sigma=sigma * upsample / 2)

    # crop with padding
    ys, xs = np.where(a > 0.5)
    pad = 10 * upsample
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, a.shape[0] - 1)
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, a.shape[1] - 1)
    sub = a[y0:y1 + 1, x0:x1 + 1]
    h, w = sub.shape

    contours = measure.find_contours(sub, 0.5)
    contours = [c for c in contours if len(c) > 30 and _area(c) > 40]
    contours.sort(key=lambda c: -_area(c))

    scale = target / max(w, h)
    paths = []
    for c in contours:
        pts = [(p[1], p[0]) for p in c]  # (row, col) -> (x, y)
        simp = _dp(pts, eps)
        simp = [(x * scale, y * scale) for x, y in simp]
        d = _bezier(simp)
        if d:
            paths.append(d)

    return {
        "width": round(w * scale, 2),
        "height": round(h * scale, 2),
        "viewBox": f"0 0 {round(w * scale, 2)} {round(h * scale, 2)}",
        "paths": paths,
    }


def _area(c):
    x = c[:, 1]
    y = c[:, 0]
    return abs(float(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))) / 2.0


def _dp(points, eps):
    n = len(points)
    if n < 3:
        return points
    pts = np.array(points, dtype=float)
    keep = np.zeros(n, dtype=bool)
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        a, b = pts[i], pts[j]
        ab = b - a
        norm = math.hypot(ab[0], ab[1])
        seg = pts[i + 1:j] - a
        if norm == 0:
            dist = np.hypot(seg[:, 0], seg[:, 1])
        else:
            dist = np.abs(ab[0] * seg[:, 1] - ab[1] * seg[:, 0]) / norm
        k = int(np.argmax(dist))
        if dist[k] > eps:
            keep[i + 1 + k] = True
            stack.append((i, i + 1 + k))
            stack.append((i + 1 + k, j))
    return [tuple(p) for p in pts[keep]]


def _bezier(points):
    n = len(points)
    if n < 3:
        return None
    closed = math.dist(points[0], points[-1]) < 0.01
    pts = points[:-1] if closed else points
    n = len(pts)
    if n < 3:
        return None
    d = f"M {pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n if closed else n - 1):
        p0 = pts[(i - 1) % n]
        p1 = pts[i % n]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        d += (f" C {c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} "
              f"{p2[0]:.1f} {p2[1]:.1f}")
    return d + (" Z" if closed else "")


if __name__ == "__main__":
    data = build_paths()
    json.dump(data, open("/tmp/logo_paths.json", "w"))
    print(data["viewBox"], "paths:", len(data["paths"]),
          "len:", sum(len(p) for p in data["paths"]))
