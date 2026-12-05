#!/usr/bin/env python3
"""
PEYMANO — logo vectorization tool (reproducible).

Takes the official raster logo supplied by the brand owner, crops the emblem,
traces it with Potrace (via the pure-python `potracer`) and writes the SVG
variants used by the product.

The geometry is preserved exactly as supplied: no redraw, no simplification of
meaningful detail, no added shapes. Only the fill color changes per variant.

Usage:
    pip install potracer pillow
    python3 tools/vectorize_logo.py <source.png> <out_dir>
"""
from __future__ import annotations

import os
import subprocess
import sys

import potrace
from PIL import Image

# Crop box measured on the supplied 1536x1024 master (left, top, width, height).
CROP = (566, 239, 404, 416)
# Potrace runs on an upscaled copy so that curve fitting follows the soft
# anti-aliased edges of the original instead of the pixel grid.
UPSCALE = 6
TURDSIZE = 60
OPTI_TOLERANCE = 0.2

VARIANTS = {
    "peymano-logo-master": None,  # keep the original light-on-dark relationship
    "peymano-logo-orange": "#FF784D",
    "peymano-logo-white": "#F7F4F1",
    "peymano-logo-dark": "#100F0E",
}


def fmt(v: float) -> str:
    return ("%.2f" % v).rstrip("0").rstrip(".")


def trace(src: str) -> str:
    im = Image.open(src).convert("RGB").crop(
        (CROP[0], CROP[1], CROP[0] + CROP[2], CROP[1] + CROP[3])
    )
    big = im.resize((im.width * UPSCALE, im.height * UPSCALE), Image.LANCZOS).convert("L")
    mask = big.point(lambda v: 255 if v > 128 else 0, mode="1")
    path = potrace.Bitmap(mask).trace(
        turdsize=TURDSIZE, alphamax=1.0, opticurve=True, opttolerance=OPTI_TOLERANCE
    )
    out: list[str] = []
    for curve in path:
        start = curve.start_point
        out.append(f"M{fmt(start.x / UPSCALE)} {fmt(start.y / UPSCALE)}")
        for seg in curve:
            if seg.is_corner:
                out.append(
                    f"L{fmt(seg.c.x / UPSCALE)} {fmt(seg.c.y / UPSCALE)}"
                    f"L{fmt(seg.end_point.x / UPSCALE)} {fmt(seg.end_point.y / UPSCALE)}"
                )
            else:
                out.append(
                    f"C{fmt(seg.c1.x / UPSCALE)} {fmt(seg.c1.y / UPSCALE)} "
                    f"{fmt(seg.c2.x / UPSCALE)} {fmt(seg.c2.y / UPSCALE)} "
                    f"{fmt(seg.end_point.x / UPSCALE)} {fmt(seg.end_point.y / UPSCALE)}"
                )
        out.append("Z")
    return "".join(out)


def svg(d: str, color: str, backdrop: str | None = None) -> str:
    rect = (
        f'<rect width="{CROP[2]}" height="{CROP[3]}" fill="{backdrop}"/>'
        if backdrop
        else ""
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CROP[2]} {CROP[3]}" '
        f'width="{CROP[2]}" height="{CROP[3]}" role="img" aria-label="پیمانو">'
        f"<title>پیمانو | PEYMANO</title>{rect}"
        f'<path fill="{color}" fill-rule="evenodd" d="{d}"/></svg>\n'
    )


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    d = trace(src)
    written = []
    for name, color in VARIANTS.items():
        if color is None:
            body = svg(d, "#F7F4F1", "#100F0E")
        else:
            body = svg(d, color)
        path = os.path.join(out_dir, f"{name}.svg")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(body)
        written.append(path)
    print("\n".join(written))
    # High resolution PNGs are rendered from the SVG (real vector output),
    # never from the raster master.
    renderer = os.environ.get("RESVG_RENDERER")
    if renderer:
        for name, color in (("white", "#F7F4F1"), ("orange", "#FF784D"), ("dark", "#100F0E")):
            svg_path = os.path.join(out_dir, f"peymano-logo-{name}.svg")
            subprocess.run(
                ["node", renderer, svg_path, os.path.join(out_dir, f"peymano-logo-{name}-1024.png"), "1024", color],
                check=True,
            )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
