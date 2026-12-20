#!/usr/bin/env python3
"""Build a 1200x630 Open Graph card for every icon -> public/og/<category>/<name>.jpg."""

from __future__ import annotations

import importlib.util
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("og_base", ROOT / "scripts" / "generate-og-image.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)  # reuses render_svg / compose_tile / load_font

DATA = ROOT / "app" / "icons-data.json"
SVG_ROOT = ROOT / "package" / "svg"
OUT_ROOT = ROOT / "public" / "og"
W, H = 1200, 630

LABELS = {"nft": "NFT", "dexes": "DEXes", "decommissioned": "Decommissioned"}


def label(cat: str) -> str:
    return LABELS.get(cat.lower(), cat[:1].upper() + cat[1:])


def background() -> Image.Image:
    bg = base.vertical_gradient((W, H), (9, 9, 16), (12, 10, 22)).convert("RGBA")
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse((600, -100, 1350, 500), fill=(153, 69, 255, 110))
    d.ellipse((760, 260, 1300, 760), fill=(20, 241, 149, 60))
    layer = layer.filter(ImageFilter.GaussianBlur(90))
    bg = Image.alpha_composite(bg, layer)
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(grid)
    for x in range(0, W, 48):
        g.line((x, 0, x, H), fill=(255, 255, 255, 12), width=1)
    for y in range(0, H, 48):
        g.line((0, y, W, y), fill=(255, 255, 255, 12), width=1)
    return Image.alpha_composite(bg, grid)


def fit_text(draw, text, max_w, start, weight):
    size = start
    while size > 28:
        f = base.load_font(size, weight)
        if draw.textlength(text, font=f) <= max_w:
            return f
        size -= 4
    return base.load_font(28, weight)


def main() -> int:
    if OUT_ROOT.exists():
        shutil.rmtree(OUT_ROOT)
    data = json.loads(DATA.read_text())
    bg = background()
    sol = base.render_svg(base.SOLANA_MARK, 40)
    tile_size = 340
    tx, ty = 90, (H - tile_size) // 2
    text_x = tx + tile_size + 70
    max_w = W - text_x - 70
    done = 0
    for icon in data["icons"]:
        svg = SVG_ROOT / icon["category"] / f"{icon['name']}.svg"
        if not svg.exists():
            continue
        im = bg.copy()
        tile = base.compose_tile(svg, tile_size)
        im.paste(tile, (tx, ty), tile)
        d = ImageDraw.Draw(im)
        name_font = fit_text(d, icon["name"], max_w, 88, 700)
        cat_font = base.load_font(32, 500)
        url_font = base.load_font(26, 600)
        nb = d.textbbox((0, 0), icon["name"], font=name_font)
        name_h = nb[3] - nb[1]
        top = H // 2 - (name_h + 70) // 2 - 40
        d.text((text_x, top - nb[1]), icon["name"], font=name_font, fill=(255, 255, 255, 255))
        d.text(
            (text_x, top + name_h + 24),
            f"{label(icon['category'])} · SVG & PNG",
            font=cat_font,
            fill=(186, 184, 204, 255),
        )
        d.text((text_x + 52, H - 120), "icons.sol.new", font=url_font, fill=(20, 241, 149, 255))
        im.paste(sol, (text_x, H - 125), sol)
        out = OUT_ROOT / icon["category"] / f"{icon['name']}.jpg"
        out.parent.mkdir(parents=True, exist_ok=True)
        im.convert("RGB").save(out, "JPEG", quality=84, optimize=True, subsampling=0)
        done += 1
    print(f"Wrote {done} icon OG cards to {OUT_ROOT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
